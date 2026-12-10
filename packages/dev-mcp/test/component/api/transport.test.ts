import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../../../src/services/ApiService/index.js';
import { JsonHttpClient } from '../../../src/services/ApiService/JsonHttpClient.js';

afterEach(() => vi.useRealTimers());

describe('API component boundaries', () => {
  it('constructs the facade without performing requests or scheduling deadlines', () => {
    vi.useFakeTimers();
    const fetch = vi.fn<typeof globalThis.fetch>();

    new ApiService({
      apiHost: 'https://api.example/method/',
      apiVersion: '5.131',
      timeoutMs: 100,
      fetch,
    });

    expect(fetch).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('leaves HTTP 400 OAuth semantics to the protocol client without logging the body', async () => {
    const payload = { error: 'authorization_pending', diagnostic: 'fixture-private-secret' };
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(Response.json(payload, { status: 400 }));
    const logger = { debug: vi.fn() };
    const http = new JsonHttpClient({ timeoutMs: 100, fetch, logger });

    await expect(
      http.request({
        operation: 'code_auth_token',
        url: new URL('https://oauth.example/code_auth_token?device_id=fixture-private-secret'),
      }),
    ).resolves.toEqual({ ok: false, status: 400, body: payload });

    expect(JSON.stringify(logger.debug.mock.calls)).not.toContain('fixture-private-secret');
  });

  it('cleans up a request deadline when fetch throws synchronously', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(() => {
      throw new Error('private native failure');
    });
    const http = new JsonHttpClient({ timeoutMs: 100, fetch });

    await expect(
      http.request({
        operation: 'test',
        url: new URL('https://api.example/test'),
      }),
    ).rejects.toMatchObject({ code: 'NETWORK_ERROR' });

    expect(vi.getTimerCount()).toBe(0);
  });

  it('detaches caller cancellation when a request has completed', async () => {
    vi.useFakeTimers();
    const caller = new AbortController();
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(Response.json({ ok: true }));
    const http = new JsonHttpClient({ timeoutMs: 100, fetch });

    await expect(
      http.request({
        operation: 'test',
        url: new URL('https://api.example/test'),
        signal: caller.signal,
      }),
    ).resolves.toMatchObject({ body: { ok: true } });
    const completedRequestSignal = fetch.mock.calls[0]![1]?.signal;
    caller.abort('fixture-private-reason');

    expect(completedRequestSignal?.aborted).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['cancel', 'timeout'] as const)(
    'keeps parallel requests isolated after %s',
    async (failure) => {
      vi.useFakeTimers();
      const firstCaller = new AbortController();
      let completeSecond!: (response: Response) => void;
      const fetch = vi
        .fn<typeof globalThis.fetch>()
        .mockImplementationOnce(() => new Promise(() => {}))
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              completeSecond = resolve;
            }),
        );
      const http = new JsonHttpClient({ timeoutMs: 100, fetch });
      const first = http.request({
        operation: 'first',
        url: new URL('https://api.example/first'),
        timeoutMs: 10,
        signal: firstCaller.signal,
      });
      const firstFailure = expect(first).rejects.toMatchObject({
        code: failure === 'cancel' ? 'ABORTED' : 'TIMEOUT',
      });
      const second = http.request({
        operation: 'second',
        url: new URL('https://api.example/second'),
      });

      if (failure === 'cancel') {
        firstCaller.abort();
      } else {
        await vi.advanceTimersByTimeAsync(10);
      }

      await firstFailure;
      expect(fetch.mock.calls[1]![1]?.signal?.aborted).toBe(false);
      completeSecond(Response.json({ second: 'complete' }));
      await expect(second).resolves.toMatchObject({ body: { second: 'complete' } });
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it('takes a private snapshot of configured request headers', async () => {
    const headers = { origin: 'https://original.example' };
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async () => {
      return Response.json({ response: { total_count: 0, items: [] } });
    });
    const api = new ApiService({
      apiHost: 'https://api.example/method/',
      apiVersion: '5.131',
      timeoutMs: 100,
      headers,
      fetch,
    });
    headers.origin = 'https://changed.example';

    await api.searchDocumentation(
      { query: 'query', lang: 'en', count: 10, offset: 0 },
      'fixture-token',
    );

    expect(fetch.mock.calls[0]![1]?.headers).toMatchObject({ origin: 'https://original.example' });
  });
});
