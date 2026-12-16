import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '@services/ApiService';
import { DocumentationResponseError } from '../../../src/services/ApiService/errors.js';

const query = { query: 'query', lang: 'ru', count: 10, offset: 0 };
const challenge = { auth_code: 'fixture-code', device_id: 'fixture-device' };

function setup(payload: unknown, status = 200) {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValue(Response.json(payload, { status }));
  const api = new ApiService({
    apiHost: 'https://api.vk.ru/method/',
    apiVersion: '5.131',
    timeoutMs: 100,
    fetch,
  });

  return { api, fetch };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('documentation response validation', () => {
  it.each([
    { items: [] },
    { total_count: '10', items: [] },
    { total_count: 1, items: [{ title: 'private incomplete item' }] },
  ])('rejects an invalid search response without returning its contents %#', async (payload) => {
    const { api } = setup({ response: payload });

    const response = api.searchDocumentation(query, 'fixture-secret');

    await expect(response).rejects.toBeInstanceOf(DocumentationResponseError);
    await expect(response).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it.each([false, true])(
    'preserves article visibility %s and the requested path',
    async (is_hidden) => {
      const contents = {
        type: 'article',
        title: 'Article',
        description: '',
        path: '/article',
        page_id: 'id',
        is_hidden,
        text: 'text',
      };
      const { api, fetch } = setup({
        response: { code: 200, page: { type: 'article', contents } },
      });

      await expect(
        api.getDocumentationPage('/article', 'ru', 'fixture-secret'),
      ).resolves.toMatchObject({ page: { contents } });
      const url = new URL(String(fetch.mock.calls[0]![0]));
      expect(url.searchParams.get('page')).toBe('/article');
      expect(url.searchParams.get('lang')).toBe('ru');
    },
  );

  it.each(['article', 'method'] as const)(
    'reads a public %s page when is_hidden is absent',
    async (type) => {
      const contents = {
        type,
        title: 'Public page',
        description: '',
        path: '/public-page',
        page_id: 'public-page',
        text: 'Public documentation',
      };
      const { api } = setup({ response: { code: 200, page: { type, contents } } });

      await expect(
        api.getDocumentationPage('/public-page', 'en', 'fixture-secret'),
      ).resolves.toMatchObject({ page: { type, contents: { ...contents, is_hidden: false } } });
    },
  );

  it.each([null, 'false', 0])('rejects malformed page visibility %s', async (is_hidden) => {
    const contents = {
      type: 'article',
      title: 'Article',
      description: '',
      path: '/article',
      page_id: 'id',
      is_hidden,
      text: 'text',
    };
    const { api } = setup({ response: { code: 200, page: { type: 'article', contents } } });

    await expect(
      api.getDocumentationPage('/article', 'ru', 'fixture-secret'),
    ).rejects.toBeInstanceOf(DocumentationResponseError);
  });

  it.each([
    { code: 404, page: {} },
    { code: 200, page: { type: 'method', contents: { type: 'article' } } },
    { code: 200, page: { type: 'article', contents: { text: null } } },
  ])('rejects missing or mismatched page contents %#', async (payload) => {
    const { api } = setup({ response: payload });

    await expect(
      api.getDocumentationPage('/article', 'ru', 'fixture-secret'),
    ).rejects.toBeInstanceOf(DocumentationResponseError);
  });
});

describe('code OAuth API', () => {
  it('returns a browser challenge with private device id separate from its URL', async () => {
    const { api, fetch } = setup(challenge);

    const result = await api.requestAuthChallenge();

    expect(result).toEqual({
      status: 'pending',
      authorizationUrl: 'https://oauth.vk.ru/code_auth?stage=check&code=fixture-code&revoke=1',
      deviceId: 'fixture-device',
    });
    const url = new URL(String(fetch.mock.calls[0]![0]));
    expect(url.pathname).toBe('/get_auth_code');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      scope: 'offline',
      client_id: '54795792',
    });
    expect(fetch.mock.calls[0]![1]).toMatchObject({ redirect: 'error' });
  });

  it('accepts a direct token response and preserves unknown expiry', async () => {
    const { api } = setup({ response: { access_token: 'fixture-secret', expires_in: '0' } });

    await expect(api.requestAuthChallenge()).resolves.toEqual({
      status: 'authorized',
      token: { accessToken: 'fixture-secret', expiresIn: null },
    });
  });

  it('rejects an already expired challenge instead of returning an obsolete link', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_800_000_000_000);
    const { api } = setup({ ...challenge, expires_in: 1_799_999_999 });
    await expect(api.requestAuthChallenge()).rejects.toMatchObject({
      code: 'expired_token',
      stage: 'get_auth_code',
    });
  });

  it('rejects a challenge with a malformed deadline', async () => {
    const { api } = setup({ ...challenge, expires_in: 'not-a-timestamp' });
    await expect(api.requestAuthChallenge()).rejects.toMatchObject({
      code: 'INVALID_EXPIRY',
      stage: 'get_auth_code',
    });
  });

  it('applies the configured application to challenge and polling', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(Response.json(challenge))
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-secret', expires_in: '3600' }));
    const api = new ApiService({
      apiHost: 'https://api.vk.ru/method/',
      apiVersion: '5.131',
      timeoutMs: 100,
      clientId: 12345,
      fetch,
    });

    await api.requestAuthChallenge();
    await expect(api.pollAuthorization('fixture-device')).resolves.toEqual({
      status: 'authorized',
      token: { accessToken: 'fixture-secret', expiresIn: 3600 },
    });

    for (const [input] of fetch.mock.calls) {
      const url = new URL(String(input));
      expect(url.searchParams.get('client_id')).toBe('12345');
    }
  });

  it.each([
    ['authorization_pending', 2000],
    ['slow_down', 5000],
  ])('decodes HTTP 400 %s as pending with its polling interval', async (error, interval) => {
    const { api } = setup({ error }, 400);

    await expect(api.pollAuthorization('fixture-device')).resolves.toEqual({
      status: 'pending',
      pollIntervalMs: interval,
    });
  });

  it.each([
    {},
    { auth_code: 'code' },
    { auth_code: '', device_id: 'device' },
    { auth_code: 'code', device_id: [] },
    null,
  ])('rejects an incomplete challenge %#', async (payload) => {
    const { api } = setup(payload);

    await expect(api.requestAuthChallenge()).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
      stage: 'get_auth_code',
    });
  });

  it.each([undefined, null, 0, '0'])('normalizes unknown code expiry %s', async (expires_in) => {
    const { api } = setup({ access_token: 'fixture-secret', expires_in });

    await expect(api.pollAuthorization('fixture-device')).resolves.toMatchObject({
      token: { accessToken: 'fixture-secret', expiresIn: null },
    });
  });

  it.each([-1, 'broken', {}, 'Infinity', '9000000000000000'])(
    'rejects invalid code expiry %s',
    async (expires_in) => {
      const { api } = setup({ access_token: 'fixture-secret', expires_in });

      await expect(api.pollAuthorization('fixture-device')).rejects.toMatchObject({
        code: 'INVALID_EXPIRY',
        stage: 'code_auth_token',
      });
    },
  );

  it.each([undefined, '', '   ', 42])('rejects an invalid token %s', async (access_token) => {
    const { api } = setup({ access_token });

    await expect(api.pollAuthorization('fixture-device')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
      stage: 'code_auth_token',
    });
  });

  it('maps a null token to access denied', async () => {
    const { api } = setup({ access_token: null });

    await expect(api.pollAuthorization('fixture-device')).rejects.toMatchObject({
      code: 'access_denied',
      stage: 'code_auth_token',
    });
  });

  it('exposes only an allowlisted provider code, never raw diagnostics', async () => {
    const { api } = setup(
      { error: 'private-provider-error', error_description: 'fixture-private-secret' },
      400,
    );
    const error = await api.requestAuthChallenge().catch((failure: unknown) => failure);

    expect(error).toMatchObject({ code: 'VK_ERROR', stage: 'get_auth_code' });
    expect(JSON.stringify(error)).not.toContain('private');
  });

  it('rejects invalid application configuration before contacting OAuth', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const api = new ApiService({
      apiHost: 'https://api.vk.ru/method/',
      apiVersion: '5.131',
      timeoutMs: 100,
      clientId: -1,
      fetch,
    });

    await expect(api.requestAuthChallenge()).rejects.toMatchObject({
      code: 'INVALID_CLIENT_ID',
      stage: 'get_auth_code',
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sanitizes network errors while preserving the failing stage', async () => {
    const { api, fetch } = setup(challenge);
    fetch.mockRejectedValueOnce(new Error('fixture-private-secret'));

    await expect(api.requestAuthChallenge()).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
      stage: 'get_auth_code',
    });
  });
});
