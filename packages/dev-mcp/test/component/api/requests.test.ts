import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '@services/ApiService';
import { VkApiError } from '../../../src/services/ApiService/errors.js';

const apiHost = 'https://api.vk.ru/method/';

function setup(response = Response.json({ response: { total_count: 0, items: [] } })) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
  const logger = { debug: vi.fn() };
  const client = new ApiService({ apiHost, apiVersion: '5.131', timeoutMs: 100, fetch, logger });
  return { client, fetch, logger };
}

afterEach(() => vi.useRealTimers());

describe('VK HTTP requests', () => {
  it('sends search credentials only in the header and refuses redirects', async () => {
    const { client, fetch, logger } = setup();
    await expect(
      client.searchDocumentation(
        { query: 'роутер', lang: 'ru', count: 10, offset: 0 },
        'test-token',
      ),
    ).resolves.toEqual({ total_count: 0, items: [] });
    const [url, options] = fetch.mock.calls[0]!;
    expect(new URL(String(url)).origin + new URL(String(url)).pathname).toBe(
      `${apiHost}documentation.search`,
    );
    expect(new URL(String(url)).searchParams.get('query')).toBe('роутер');
    expect(new URL(String(url)).searchParams.get('v')).toBe('5.131');
    expect(String(url)).not.toContain('test-token');
    expect(options).toMatchObject({
      headers: { authorization: 'Bearer test-token' },
      redirect: 'error',
    });
    expect(JSON.stringify(logger.debug.mock.calls)).not.toContain('роутер');
    expect(JSON.stringify(logger.debug.mock.calls)).not.toContain('test-token');
  });

  it('preserves safe VK error codes without exposing raw provider details', async () => {
    const { client } = setup(
      Response.json(
        { error: { error_code: 5, error_msg: 'private token and account data' } },
        { status: 401 },
      ),
    );
    const error = await client
      .searchDocumentation({ query: 'query', lang: 'ru', count: 10, offset: 0 }, 'secret')
      .catch((value: unknown) => value);
    expect(error).toBeInstanceOf(VkApiError);
    expect(error).toMatchObject({ code: 5, message: 'VK API error 5' });
    expect(JSON.stringify(error)).not.toContain('private');
  });

  it.each([429, 500])('rejects HTTP %s even when the body looks successful', async (status) => {
    const { client } = setup(Response.json({ response: { ok: true } }, { status }));
    await expect(
      client.searchDocumentation({ query: 'query', lang: 'ru', count: 10, offset: 0 }, 'secret'),
    ).rejects.toMatchObject({ code: 'HTTP_ERROR', status });
  });

  it.each([{}, { error: { error_code: '5' } }, { response: {}, error: { error_code: 5 } }, null])(
    'rejects a malformed or ambiguous API envelope %#',
    async (payload) => {
      const { client } = setup(Response.json(payload));
      await expect(
        client.searchDocumentation({ query: 'query', lang: 'ru', count: 10, offset: 0 }, 'secret'),
      ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
    },
  );

  it('rejects HTML without surfacing its contents', async () => {
    const { client } = setup(new Response('<html>private data</html>'));
    await expect(
      client.searchDocumentation({ query: 'query', lang: 'ru', count: 10, offset: 0 }, 'secret'),
    ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('sanitizes network failures', async () => {
    const { client, fetch } = setup();
    fetch.mockRejectedValue(new Error('secret raw fetch diagnostic'));
    await expect(
      client.searchDocumentation({ query: 'query', lang: 'ru', count: 10, offset: 0 }, 'secret'),
    ).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      message: 'Could not reach VK API',
    });
  });

  it('enforces the deadline and aborts a stalled request', async () => {
    vi.useFakeTimers();
    const { client, fetch } = setup();
    fetch.mockImplementation(() => new Promise(() => {}));
    const result = client.searchDocumentation(
      { query: 'query', lang: 'ru', count: 10, offset: 0 },
      'secret',
    );
    const expectation = expect(result).rejects.toMatchObject({ code: 'TIMEOUT' });
    await vi.advanceTimersByTimeAsync(100);
    await expectation;
    expect(fetch.mock.calls[0]![1]?.signal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('honors caller cancellation before and during a request', async () => {
    const { client, fetch } = setup();
    const before = new AbortController();
    before.abort('private reason');
    await expect(
      client.searchDocumentation(
        { query: 'query', lang: 'ru', count: 10, offset: 0 },
        'secret',
        before.signal,
      ),
    ).rejects.toMatchObject({ code: 'ABORTED' });
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockImplementation(() => new Promise(() => {}));
    const during = new AbortController();
    const result = client.searchDocumentation(
      { query: 'query', lang: 'ru', count: 10, offset: 0 },
      'secret',
      during.signal,
    );
    during.abort('private reason');
    await expect(result).rejects.toMatchObject({
      code: 'ABORTED',
      message: 'VK API request was cancelled',
    });
    expect(fetch.mock.calls[0]![1]?.signal?.aborted).toBe(true);
  });

  it('applies the deadline to response-body reading as well as response headers', async () => {
    vi.useFakeTimers();
    const { client, fetch } = setup();
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => new Promise(() => {}),
    } as Response);
    const expectation = expect(
      client.searchDocumentation({ query: 'query', lang: 'ru', count: 10, offset: 0 }, 'secret'),
    ).rejects.toMatchObject({ code: 'TIMEOUT' });
    await vi.advanceTimersByTimeAsync(100);
    await expectation;
  });
});
