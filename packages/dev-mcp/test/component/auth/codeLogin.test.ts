import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '@services/AuthService';
import { AccessTokenManager } from '../../../src/services/AuthService/credentials/AccessTokenManager.js';
import {
  CodeLoginFlow,
  CODE_LOGIN_TTL_MS,
} from '../../../src/services/AuthService/CodeLoginFlow.js';
import { createAuthApi, MemoryCredentialStore } from '../../support/authHarness.js';

const challenge = { auth_code: 'fixture-browser-code', device_id: 'fixture-private-device' };
let store: MemoryCredentialStore;
let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;
let tokens: AccessTokenManager;
let flow: CodeLoginFlow;
let auth: AuthService;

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

describe('code code auth', () => {
  it('has no constructor IO and returns a shared challenge before polling', async () => {
    expect(store.read).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockResolvedValueOnce(Response.json(challenge));
    const [first, second] = await Promise.all([auth.start(), auth.start()]);
    expect(first).toEqual(second);
    expect(first.status).toBe('pending');
    expect(fetchMock).toHaveBeenCalledOnce();
    const url = new URL(fetchMock.mock.calls[0]![0] as URL);
    expect(url.origin).toBe('https://oauth.vk.ru');
    expect(url.pathname).toBe('/get_auth_code');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: '54795792',
      scope: 'offline',
    });
    expect(Object.fromEntries(new URL(first.authorizationUrl!).searchParams)).toEqual({
      stage: 'check',
      code: challenge.auth_code,
      revoke: '1',
    });
    expect(JSON.stringify(first)).not.toContain(challenge.device_id);
    expect(store.write).not.toHaveBeenCalled();
  });

  it('finishes and stores a profiled credential without any status calls', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-secret', expires_in: '0' }));
    await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect(store.record).toMatchObject({
      schemaVersion: 1,
      profile: 'code:54795792',
      expiresAt: null,
    });
    expect(await auth.getValidAccessToken()).toBe('fixture-secret');
    const status = await auth.status();
    expect(status).toMatchObject({ status: 'authorized', testMode: false });
    expect(JSON.stringify(status)).not.toContain('fixture-secret');
    expect(JSON.stringify(status)).not.toContain(challenge.device_id);
    expect(JSON.stringify(status)).not.toContain(challenge.auth_code);
    expect(fetchMock.mock.calls[1]![1]).toMatchObject({
      redirect: 'error',
      signal: expect.any(AbortSignal),
    });
  });

  it('restores a matching credential in a fresh auth service without contacting VK', async () => {
    store.record = {
      schemaVersion: 1,
      profile: 'code:54795792',
      accessToken: 'fixture-secret',
      expiresAt: null,
      obtainedAt: Date.now(),
    };
    expect((await auth.start()).status).toBe('authorized');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(JSON.stringify(await auth.status())).not.toContain('fixture-secret');
  });

  it('polls the challenged device and stores the token expiry', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-token', expires_in: '3600' }));
    await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect((await auth.status()).status).toBe('authorized');
    const poll = new URL(fetchMock.mock.calls[1]![0] as URL);
    expect(poll.pathname).toBe('/code_auth_token');
    expect(poll.searchParams.get('device_id')).toBe(challenge.device_id);
    expect(store.record!.expiresAt! - store.record!.obtainedAt).toBe(3_600_000);
  });

  it('waits for pending consent and shares one worker between observers', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(Response.json({ error: 'authorization_pending' }, { status: 400 }))
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-token', expires_in: 0 }));
    await auth.start();
    const observers = [auth.status(25), auth.status(25)];
    await vi.advanceTimersByTimeAsync(2000);
    expect(flow.snapshot().status).toBe('pending');
    expect(store.write).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(2000);
    expect((await Promise.all(observers)).map((status) => status.status)).toEqual([
      'authorized',
      'authorized',
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(store.write).toHaveBeenCalledOnce();
  });

  it('backs off for slow_down', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(Response.json({ error: 'slow_down' }, { status: 400 }))
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-token', expires_in: 0 }));
    await auth.start();
    await vi.advanceTimersByTimeAsync(6999);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect((await auth.status()).status).toBe('authorized');
  });

  it('waits for VK consent before replacing an unprofiled credential', async () => {
    const previous = { accessToken: 'fixture-old', expiresAt: null, obtainedAt: 1 };
    store.record = previous;
    const expiresAt = (Math.floor(Date.now() / 1000) + 60) * 1000;
    fetchMock
      .mockResolvedValueOnce(Response.json({ ...challenge, expires_in: expiresAt / 1000 }))
      .mockResolvedValueOnce(
        Response.json(
          {
            error: 'invalid_request',
            error_description: 'auth for this device_id has not been approved yet',
          },
          { status: 401 },
        ),
      )
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-new', expires_in: 0 }));

    expect(await auth.start()).toMatchObject({ status: 'pending', expiresAt });
    await vi.advanceTimersByTimeAsync(2000);
    expect(await auth.status()).toMatchObject({ status: 'pending' });
    expect(JSON.stringify(await auth.status())).not.toContain('device_id');
    expect(store.record).toEqual(previous);
    expect(store.write).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2000);
    expect(await auth.status()).toMatchObject({ status: 'authorized' });
    expect(store.record).toMatchObject({
      accessToken: 'fixture-new',
      schemaVersion: 1,
      profile: 'code:54795792',
    });
  });

  it('still fails other invalid_request responses without replacing credentials', async () => {
    const previous = { accessToken: 'fixture-old', expiresAt: null, obtainedAt: 1 };
    store.record = previous;
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(
        Response.json(
          { error: 'invalid_request', error_description: 'fixture-invalid-device' },
          { status: 401 },
        ),
      );
    await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect(await auth.status()).toMatchObject({
      status: 'failed',
      errorCode: 'invalid_request',
      stage: 'code_auth_token',
    });
    expect(store.record).toEqual(previous);
    expect(store.write).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('expires at VK challenge deadline rather than the local fallback', async () => {
    const expiresAt = (Math.floor(Date.now() / 1000) + 60) * 1000;
    fetchMock.mockImplementation(async (input) =>
      new URL(input as URL).pathname === '/get_auth_code'
        ? Response.json({ ...challenge, expires_in: expiresAt / 1000 })
        : Response.json(
            {
              error: 'invalid_request',
              error_description: 'auth for this device_id has not been approved yet',
            },
            { status: 401 },
          ),
    );
    const lifetime = expiresAt - Date.now();
    expect(await auth.start()).toMatchObject({ status: 'pending', expiresAt });
    await vi.advanceTimersByTimeAsync(lifetime - 1);
    expect((await auth.status()).status).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect((await auth.status()).status).toBe('expired');
    const requests = fetchMock.mock.calls.length;
    await vi.advanceTimersByTimeAsync(4000);
    expect(fetchMock).toHaveBeenCalledTimes(requests);
    expect(store.write).not.toHaveBeenCalled();
  });

  it('cancels an observer without cancelling the login worker', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-token', expires_in: 0 }));
    await auth.start();
    const controller = new AbortController();
    const observer = auth.status(25, controller.signal);
    controller.abort();
    expect((await observer).status).toBe('pending');
    await vi.advanceTimersByTimeAsync(2000);
    expect((await auth.status()).status).toBe('authorized');
  });

  it('does not persist an invalid token response', async () => {
    const accessToken = 42;
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(Response.json({ access_token: accessToken, expires_in: 0 }));
    await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect((await auth.status()).status).toBe('failed');
    expect(store.write).not.toHaveBeenCalled();
  });

  it('fails authorization without persisting an invalid expiry', async () => {
    const expiresIn = -1;
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(
        Response.json({ access_token: 'fixture-token', expires_in: expiresIn }),
      );
    await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect((await auth.status()).errorCode).toBe('INVALID_EXPIRY');
    expect(store.write).not.toHaveBeenCalled();
  });

  it('reports safe keychain errors instead of claiming success', async () => {
    store.write.mockRejectedValueOnce(new Error('fixture-private-native-detail'));
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-token', expires_in: 0 }));
    await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    expect(await auth.status()).toMatchObject({
      status: 'failed',
      errorCode: 'KEYCHAIN_ERROR',
      stage: 'keychain',
    });
    expect(JSON.stringify(await auth.status())).not.toContain('fixture-private-native-detail');
  });

  it('supports an immediate token response from get_auth_code', async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ response: { access_token: 'fixture-immediate', expires_in: 0 } }),
    );
    expect((await auth.start()).status).toBe('authorized');
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(store.write).toHaveBeenCalledOnce();
  });

  it('expires a challenge, clears its URL, and permits a fresh login', async () => {
    fetchMock.mockImplementation(async (input) =>
      new URL(input as URL).pathname === '/get_auth_code'
        ? Response.json(challenge)
        : Response.json({ error: 'authorization_pending' }),
    );
    await auth.start();
    await vi.advanceTimersByTimeAsync(CODE_LOGIN_TTL_MS);
    expect((await auth.status()).status).toBe('expired');
    expect(flow.snapshot().authorizationUrl).toBeUndefined();
    expect((await auth.start()).status).toBe('pending');
  });

  it('cancels the pending wait and poll on shutdown', async () => {
    let pollSignal: AbortSignal | undefined;
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockImplementationOnce(async (_input, init) => {
        pollSignal = init!.signal!;
        return new Promise<Response>((_resolve, reject) =>
          pollSignal!.addEventListener('abort', () => reject(new Error('aborted')), { once: true }),
        );
      });
    await auth.start();
    const waiting = auth.status(25);
    await vi.advanceTimersByTimeAsync(2000);
    await auth.close();
    expect(pollSignal!.aborted).toBe(true);
    expect((await waiting).status).toBe('cancelled');
    expect(store.write).not.toHaveBeenCalled();
  });

  it('allows native Keychain confirmation to finish after the challenge TTL', async () => {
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
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-token' }));
    await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    await enteredWrite;
    await vi.advanceTimersByTimeAsync(CODE_LOGIN_TTL_MS);
    const phaseBeforeConfirmation = flow.snapshot().status;
    releaseWrite();
    expect(phaseBeforeConfirmation).toBe('pending');
    expect((await auth.status(25)).status).toBe('authorized');
  });

  it('retries network errors in the worker without exposing native details', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockRejectedValueOnce(new Error('fixture-private-url'))
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-token' }));
    const started = await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    const status = await auth.status();
    expect(status).toMatchObject({
      status: 'pending',
      errorCode: 'NETWORK_ERROR',
      authorizationUrl: started.authorizationUrl,
    });
    expect(JSON.stringify(status)).not.toContain('fixture-private-url');
    await vi.advanceTimersByTimeAsync(2000);
    expect((await auth.status()).status).toBe('authorized');
  });

  it('fails safely for provider denial and does not save a token', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(
        Response.json(
          { error: 'access_denied', error_description: 'fixture-secret-detail' },
          { status: 400 },
        ),
      );
    await auth.start();
    await vi.advanceTimersByTimeAsync(2000);
    const status = await auth.status();
    expect(status).toMatchObject({
      status: 'failed',
      errorCode: 'access_denied',
      stage: 'code_auth_token',
    });
    expect(JSON.stringify(status)).not.toContain('fixture-secret-detail');
    expect(store.write).not.toHaveBeenCalled();
  });

  it('fails safely on HTML and permits retry', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('<html>fixture-private-details</html>'))
      .mockResolvedValueOnce(Response.json(challenge));
    const result = await auth.start();
    expect(result).toMatchObject({
      status: 'failed',
      errorCode: 'INVALID_RESPONSE',
      stage: 'get_auth_code',
    });
    expect(JSON.stringify(result)).not.toContain('fixture-private-details');
    expect((await auth.start()).status).toBe('pending');
  });
});
