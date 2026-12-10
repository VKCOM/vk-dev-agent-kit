import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService, AuthRequiredError } from '../../../src/services/AuthService/AuthService.js';
import { AccessTokenManager } from '../../../src/services/AuthService/credentials/AccessTokenManager.js';
import { CodeLoginFlow } from '../../../src/services/AuthService/CodeLoginFlow.js';
import { LoginError } from '../../../src/services/AuthService/errors.js';
import type { ApiService } from '../../../src/services/ApiService/ApiService.js';
import { VkApiError } from '../../../src/services/ApiService/errors.js';
import { createAuthApi, MemoryCredentialStore } from '../../support/authHarness.js';

let store: MemoryCredentialStore;
let tokens: AccessTokenManager;
let flow: CodeLoginFlow;
let auth: AuthService;
let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

beforeEach(() => {
  vi.useFakeTimers();
  store = new MemoryCredentialStore();
  fetchMock = vi.fn<typeof fetch>();
  tokens = new AccessTokenManager(store, { profile: 'code:54795792' });
  flow = new CodeLoginFlow(tokens, createAuthApi(fetchMock));
  auth = new AuthService(tokens, flow);
});

afterEach(async () => {
  await auth.close();
  vi.useRealTimers();
});

describe('credential identity and policy', () => {
  it('requires reauthentication for an old unversioned record without deleting it', async () => {
    store.record = { accessToken: 'fixture-old-secret', expiresAt: null, obtainedAt: Date.now() };
    expect(await auth.getTokenStatus()).toEqual({
      authorized: false,
      expiresAt: null,
      obtainedAt: null,
      testMode: false,
    });
    await expect(auth.getValidAccessToken()).rejects.toBeInstanceOf(AuthRequiredError);
    expect(store.record.accessToken).toBe('fixture-old-secret');
    expect(store.delete).not.toHaveBeenCalled();
  });

  it('refuses records from a different auth provider or application', async () => {
    store.record = {
      schemaVersion: 1,
      profile: 'code:12345',
      accessToken: 'fixture-other-secret',
      expiresAt: null,
      obtainedAt: Date.now(),
    };
    expect((await auth.status()).status).toBe('unauthorized');
    await expect(auth.getValidAccessToken()).rejects.toBeInstanceOf(AuthRequiredError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not expose a matching credential in status', async () => {
    await tokens.persist('fixture-secret', null);
    const status = await auth.getTokenStatus();
    expect(status).toMatchObject({ authorized: true, expiresAt: null, testMode: false });
    expect(JSON.stringify(status)).not.toContain('fixture-secret');
  });

  it('keeps a minute of expiry skew and rejects expired credentials locally', async () => {
    await tokens.persist('fixture-secret', 30);
    expect((await auth.getTokenStatus()).authorized).toBe(false);
    await expect(auth.getValidAccessToken()).rejects.toBeInstanceOf(AuthRequiredError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('never uses a test credential for real VK API calls', async () => {
    await tokens.persist('fixture-test-secret', null, undefined, true);
    expect(await auth.getTokenStatus()).toMatchObject({ authorized: true, testMode: true });
    await expect(auth.getValidAccessToken()).rejects.toThrow('A test token');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('invalidates only the credential that caused an authentication error', async () => {
    await tokens.persist('fixture-new-secret', null);
    await auth.invalidateToken('fixture-old-secret');
    expect(await auth.getValidAccessToken()).toBe('fixture-new-secret');
    expect(store.delete).not.toHaveBeenCalled();
    await auth.invalidateToken('fixture-new-secret');
    expect((await auth.getTokenStatus()).authorized).toBe(false);
    expect(store.delete).toHaveBeenCalledOnce();
  });

  it('does not delete another profile during conditional invalidation', async () => {
    store.record = {
      schemaVersion: 1,
      profile: 'other-provider:https://fixture.example/',
      accessToken: 'fixture-secret',
      expiresAt: null,
      obtainedAt: Date.now(),
    };
    await auth.invalidateToken('fixture-secret');
    expect(store.delete).not.toHaveBeenCalled();
  });

  it('preserves an identical pre-existing record during cancelled persistence', async () => {
    await tokens.persist('fixture-existing-secret', null);
    const existing = { ...store.record! };
    const controller = new AbortController();
    store.write.mockImplementationOnce(async () => {
      controller.abort();
    });
    await expect(
      tokens.persist('fixture-existing-secret', null, controller.signal),
    ).rejects.toThrow();
    expect(store.record).toEqual(existing);
    expect(store.delete).not.toHaveBeenCalled();
  });
});

describe('auth service lifecycle', () => {
  it('does not revive a start overlapping logout', async () => {
    fetchMock
      .mockResolvedValueOnce(
        Response.json({ auth_code: 'fixture-code', device_id: 'fixture-device' }),
      )
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-secret' }));
    const starting = auth.start();
    const loggingOut = auth.logout();
    const overlappingStart = auth.start();
    await Promise.all([starting, loggingOut, overlappingStart]);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(store.record).toBeNull();
  });

  it('logout cancels the worker before deleting the credential and allows login again', async () => {
    fetchMock
      .mockResolvedValueOnce(
        Response.json({ auth_code: 'fixture-code', device_id: 'fixture-device' }),
      )
      .mockResolvedValueOnce(
        Response.json({ auth_code: 'fixture-new-code', device_id: 'fixture-device' }),
      );
    await auth.start();
    await auth.logout();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(store.record).toBeNull();
    expect(store.delete).toHaveBeenCalledOnce();
    expect((await auth.start()).authorizationUrl).toContain('fixture-new-code');
  });

  it('logout waits for an in-flight write before clearing it', async () => {
    let releaseWrite!: () => void;
    let entered!: () => void;
    const enteredWrite = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const writeGate = new Promise<void>((resolve) => {
      releaseWrite = resolve;
    });
    store.write.mockImplementationOnce(async (token) => {
      entered();
      await writeGate;
      store.record = { ...token };
    });
    fetchMock
      .mockResolvedValueOnce(
        Response.json({ auth_code: 'fixture-code', device_id: 'fixture-device' }),
      )
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-secret' }));
    await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    await enteredWrite;
    const loggingOut = auth.logout();
    releaseWrite();
    await loggingOut;
    expect(store.record).toBeNull();
    expect((await auth.getTokenStatus()).authorized).toBe(false);
  });

  it('close cancels a start that is still reading Keychain', async () => {
    let releaseRead!: () => void;
    let entered!: () => void;
    const enteredRead = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const readGate = new Promise<void>((resolve) => {
      releaseRead = resolve;
    });
    store.read.mockImplementationOnce(async () => {
      entered();
      await readGate;
      return null;
    });
    const starting = auth.start();
    await enteredRead;
    const closing = auth.close();
    releaseRead();
    await closing;
    expect((await starting).status).toBe('cancelled');
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await auth.start()).status).toBe('cancelled');
  });
});

describe('authorized operation policy', () => {
  it('does not execute an operation without a valid credential', async () => {
    const operation = vi.fn(async () => 'unexpected');

    await expect(auth.withAccessToken(operation)).rejects.toBeInstanceOf(AuthRequiredError);

    expect(operation).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('invalidates the rejected credential while preserving a newer one', async () => {
    await tokens.persist('fixture-old-token', null);
    const rejected = new VkApiError(5);

    const operation = auth.withAccessToken(async (accessToken) => {
      expect(accessToken).toBe('fixture-old-token');
      await tokens.persist('fixture-new-token', null);
      throw rejected;
    });

    await expect(operation).rejects.toBe(rejected);
    expect(await auth.getValidAccessToken()).toBe('fixture-new-token');
    expect(store.delete).not.toHaveBeenCalled();

    await expect(
      auth.withAccessToken(async () => {
        throw rejected;
      }),
    ).rejects.toBe(rejected);
    expect((await auth.getTokenStatus()).authorized).toBe(false);
  });

  it('returns the operation result and retains credentials for unrelated errors', async () => {
    await tokens.persist('fixture-token', null);
    const operation = vi.fn(async (accessToken: string) => `${accessToken}-result`);

    await expect(auth.withAccessToken(operation)).resolves.toBe('fixture-token-result');
    expect(operation).toHaveBeenCalledWith('fixture-token');

    const unrelated = new VkApiError(3);
    await expect(
      auth.withAccessToken(async () => {
        throw unrelated;
      }),
    ).rejects.toBe(unrelated);
    expect(store.delete).not.toHaveBeenCalled();
  });
});

describe('stored authorization status recovery', () => {
  it('reports a recovered credential without a stale Keychain failure', async () => {
    await tokens.persist('fixture-recovered-token', null);
    store.read.mockRejectedValueOnce(new Error('fixture-locked-keychain'));

    expect(await auth.status()).toMatchObject({ status: 'failed', errorCode: 'KEYCHAIN_ERROR' });
    const recovered = await auth.status();

    expect(recovered).toMatchObject({ status: 'authorized', testMode: false });
    expect(recovered.errorCode).toBeUndefined();
    expect(recovered.stage).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports unsigned state after an empty Keychain becomes accessible again', async () => {
    store.read.mockRejectedValueOnce(new Error('fixture-locked-keychain'));

    expect(await auth.status()).toMatchObject({ status: 'failed', errorCode: 'KEYCHAIN_ERROR' });
    expect(await auth.status()).toEqual({
      status: 'unauthorized',
      message: 'Not signed in. Call vk_auth_login.',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('preserves a real authorization failure across a transient status-read failure', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ error: 'access_denied' }));
    expect(await auth.start()).toMatchObject({ status: 'failed', errorCode: 'access_denied' });
    store.read.mockRejectedValueOnce(new Error('fixture-locked-keychain'));

    expect(await auth.status()).toMatchObject({ status: 'failed', errorCode: 'KEYCHAIN_ERROR' });
    expect(await auth.status()).toMatchObject({
      status: 'failed',
      errorCode: 'access_denied',
      stage: 'get_auth_code',
    });
  });

  it.each([false, true])(
    'does not apply a delayed read after closure (reject=%s)',
    async (rejectRead) => {
      await tokens.persist('fixture-recovered-token', null);
      let releaseRead!: () => void;
      let enteredRead!: () => void;
      const readEntered = new Promise<void>((resolve) => {
        enteredRead = resolve;
      });
      const readGate = new Promise<void>((resolve) => {
        releaseRead = resolve;
      });
      store.read.mockImplementationOnce(async () => {
        enteredRead();
        await readGate;
        if (rejectRead) {
          throw new Error('fixture-late-read-failure');
        }
        return store.record;
      });
      const pendingStatus = auth.status();
      await readEntered;

      const closing = auth.close();
      releaseRead();
      await closing;
      const status = await pendingStatus;

      expect(status.status).toBe('unauthorized');
      expect(status.errorCode).toBeUndefined();
    },
  );

  it('does not overwrite a new attempt with an earlier status-read failure', async () => {
    let releaseRead!: () => void;
    let enteredRead!: () => void;
    const readEntered = new Promise<void>((resolve) => {
      enteredRead = resolve;
    });
    const readGate = new Promise<void>((resolve) => {
      releaseRead = resolve;
    });
    store.read.mockImplementationOnce(async () => {
      enteredRead();
      await readGate;
      throw new Error('fixture-earlier-status-read-failure');
    });
    fetchMock.mockResolvedValueOnce(
      Response.json({ auth_code: 'fixture-code', device_id: 'fixture-device' }),
    );
    const pendingStatus = auth.status();
    await readEntered;

    const starting = auth.start();
    releaseRead();
    const earlierStatus = await pendingStatus;
    const started = await starting;

    expect(earlierStatus.errorCode).toBeUndefined();
    expect(started).toMatchObject({ status: 'pending' });
    expect(started.errorCode).toBeUndefined();
  });
});

describe('authorization attempt ownership', () => {
  it('ignores a late failure from an earlier cancelled attempt', async () => {
    let rejectEarlierPoll!: (reason: Error) => void;
    const earlierPoll = new Promise<never>((_resolve, reject) => {
      rejectEarlierPoll = reject;
    });
    const api = {
      requestAuthChallenge: vi
        .fn<ApiService['requestAuthChallenge']>()
        .mockResolvedValueOnce({
          status: 'pending',
          authorizationUrl: 'https://oauth.vk.ru/code_auth?code=fixture-earlier-code',
          deviceId: 'fixture-earlier-device',
        })
        .mockResolvedValueOnce({
          status: 'pending',
          authorizationUrl: 'https://oauth.vk.ru/code_auth?code=fixture-current-code',
          deviceId: 'fixture-current-device',
        }),
      pollAuthorization: vi
        .fn<ApiService['pollAuthorization']>()
        .mockReturnValueOnce(earlierPoll)
        .mockResolvedValue({ status: 'pending', pollIntervalMs: 2000 }),
    };
    flow = new CodeLoginFlow(tokens, api);
    auth = new AuthService(tokens, flow);
    const lateFailure = new LoginError('access_denied', 'code_auth_token');
    let cancelling: Promise<void> | undefined;

    try {
      await flow.start();
      await vi.advanceTimersByTimeAsync(2000);
      expect(api.pollAuthorization).toHaveBeenCalledOnce();
      const earlierPollSignal = api.pollAuthorization.mock.calls[0]?.[1];
      expect(earlierPollSignal?.aborted).toBe(false);

      cancelling = flow.cancel();
      expect(earlierPollSignal?.aborted).toBe(true);
      await flow.start();
      expect(api.requestAuthChallenge).toHaveBeenCalledTimes(2);

      rejectEarlierPoll(lateFailure);
      await vi.advanceTimersByTimeAsync(0);
      const current = await flow.status();

      expect(current.status).toBe('pending');
      expect(current.authorizationUrl).toContain('fixture-current-code');
      expect(current.errorCode).toBeUndefined();
      expect(current.stage).toBeUndefined();
    } finally {
      rejectEarlierPoll(lateFailure);
      await flow.close();
      await cancelling;
    }
  });
});
