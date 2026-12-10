import { afterEach, describe, expect, it, vi } from 'vitest';
import { InMemoryTransport } from '@modelcontextprotocol/server';

const nativeStore = vi.hoisted(() => ({ createEntry: vi.fn() }));
vi.mock('@napi-rs/keyring', () => ({
  AsyncEntry: class {
    constructor() {
      nativeStore.createEntry();
    }
  },
}));

import { Application } from '../../src/Application.js';
import { loadConfig } from '../../src/config.js';

const applications: Application[] = [];

function createApplication() {
  const config = loadConfig({
    VK_DOCS_MCP_SHUTDOWN_TIMEOUT_MS: '20',
  });
  const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const application = new Application(config, logger);
  applications.push(application);

  return { application, logger };
}

afterEach(async () => {
  const closing = Promise.allSettled(
    applications.splice(0).map((application) => application.close()),
  );

  if (vi.isFakeTimers()) {
    await vi.advanceTimersByTimeAsync(25);
  }

  await closing;
  vi.useRealTimers();
});

describe('application ownership and lifecycle', () => {
  it('constructs and closes an auth-only application without network or Keychain IO', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const { application } = createApplication();

    await application.close();

    expect(fetch).not.toHaveBeenCalled();
    expect(nativeStore.createEntry).not.toHaveBeenCalled();
  });

  it('starts a transport once and closes owned resources only once', async () => {
    const { application } = createApplication();
    const [, transport] = InMemoryTransport.createLinkedPair();
    const startTransport = vi.spyOn(transport, 'start');
    const closeTransport = vi.spyOn(transport, 'close');
    const closeAuth = vi.spyOn(application.auth, 'close');

    const starting = application.start(transport);
    expect(application.start(transport)).toBe(starting);
    await starting;

    const closing = application.close();
    expect(application.close()).toBe(closing);
    await closing;

    expect(startTransport).toHaveBeenCalledOnce();
    expect(closeTransport).toHaveBeenCalled();
    expect(closeAuth).toHaveBeenCalledOnce();
    const transportCloseCalls = closeTransport.mock.calls.length;
    await application.close();
    expect(closeTransport).toHaveBeenCalledTimes(transportCloseCalls);
    await expect(application.start(transport)).rejects.toThrow(
      'The application is already closed.',
    );
    expect(nativeStore.createEntry).not.toHaveBeenCalled();
  });

  it('closes the transport even when authentication cleanup fails', async () => {
    const { application, logger } = createApplication();
    const [, transport] = InMemoryTransport.createLinkedPair();
    const closeTransport = vi.spyOn(transport, 'close');
    vi.spyOn(application.auth, 'close').mockRejectedValueOnce(new Error('private-native-details'));
    await application.start(transport);

    await expect(application.close()).rejects.toThrow('Failed to shut down the application.');

    expect(closeTransport).toHaveBeenCalled();
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain('private-native-details');
  });

  it('bounds shutdown when authentication cleanup never settles', async () => {
    vi.useFakeTimers();
    const { application } = createApplication();
    const [, transport] = InMemoryTransport.createLinkedPair();
    const closeTransport = vi.spyOn(transport, 'close');
    vi.spyOn(application.auth, 'close').mockImplementation(() => new Promise(() => {}));
    await application.start(transport);

    const result = expect(application.close()).rejects.toThrow('Application shutdown timed out.');
    await vi.advanceTimersByTimeAsync(20);
    await result;

    expect(closeTransport).toHaveBeenCalled();
  });

  it('releases a captured transport after startup fails', async () => {
    const { application } = createApplication();
    const [, transport] = InMemoryTransport.createLinkedPair();
    const closeTransport = vi.spyOn(transport, 'close');
    vi.spyOn(transport, 'start').mockRejectedValueOnce(new Error('startup-fixture-failure'));

    await expect(application.start(transport)).rejects.toThrow('startup-fixture-failure');
    await application.close();

    expect(closeTransport).toHaveBeenCalled();
    expect(nativeStore.createEntry).not.toHaveBeenCalled();
  });

  it('waits for an in-flight transport startup before closing it', async () => {
    const { application } = createApplication();
    const [, transport] = InMemoryTransport.createLinkedPair();
    const originalStart = transport.start.bind(transport);
    const closeTransport = vi.spyOn(transport, 'close');
    let releaseStartup!: () => void;
    const startupGate = new Promise<void>((resolve) => {
      releaseStartup = resolve;
    });
    vi.spyOn(transport, 'start').mockImplementationOnce(async () => {
      await startupGate;
      await originalStart();
    });

    const starting = application.start(transport);
    const closing = application.close();
    await Promise.resolve();
    expect(closeTransport).not.toHaveBeenCalled();

    releaseStartup();
    await starting;
    await closing;

    expect(closeTransport).toHaveBeenCalled();
    await expect(application.start(transport)).rejects.toThrow(
      'The application is already closed.',
    );
  });
});
