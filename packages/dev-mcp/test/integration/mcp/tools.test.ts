import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport, type CallToolResult } from '@modelcontextprotocol/server';
import { AuthRequiredError, CredentialStoreError } from '@services/AuthService';
import type {
  LoginStatus,
  SearchDocumentationParams,
  SearchOutcome,
  ToolDependencies,
} from '@contracts';
import { HiddenPageError } from '@services/DocumentationService';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { packageInfo } from '../../../src/packageInfo.js';
import { SERVER_INSTRUCTIONS } from '@prompts';
import { registerAuthTools, registerSearchDocsTool, registerGetPageTool } from '@tools';
import { VkApiError, VkHttpError } from '../../../src/services/ApiService/errors.js';

const searchResult: SearchOutcome = {
  totalCount: 1,
  items: [
    {
      title: 'Первые шаги',
      description: 'VK Bridge',
      page_id: '/bridge/getting-started',
      url: 'https://dev.vk.ru/bridge/getting-started',
      snippet: 'VKWebAppInit',
    },
  ],
};
const markdown = '# Первые шаги\n\nВызовите `VKWebAppInit`.\n';
const cleanup: Array<() => Promise<unknown>> = [];

afterEach(async () => {
  await Promise.allSettled(cleanup.splice(0).map((close) => close()));
});

async function connect(era: 'legacy' | 'modern' = 'legacy') {
  const start = vi.fn<() => Promise<LoginStatus>>().mockResolvedValue({
    status: 'pending',
    authorizationUrl: 'https://oauth.vk.ru/code_auth?code=public-challenge',
    message: 'Откройте ссылку в браузере с нужным аккаунтом VK.',
  });
  const status = vi
    .fn<(waitSeconds?: number, signal?: AbortSignal) => Promise<LoginStatus>>()
    .mockResolvedValue({ status: 'unauthorized', message: 'Выполните вход.' });
  const search = vi
    .fn<(params: SearchDocumentationParams, signal?: AbortSignal) => Promise<SearchOutcome>>()
    .mockResolvedValue(searchResult);
  const getPage = vi
    .fn<(page: string, lang: string, signal?: AbortSignal) => Promise<string>>()
    .mockResolvedValue(markdown);
  const logger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const dependencies: ToolDependencies = {
    auth: { start, status },
    documentation: { search, getPage },
    logger,
  };
  const server = new McpServer(packageInfo, { instructions: SERVER_INSTRUCTIONS });
  registerAuthTools(server, dependencies);
  registerSearchDocsTool(server, dependencies);
  registerGetPageTool(server, dependencies);
  const client = new Client(
    { name: 'protocol-test-client', version: '3.2.1' },
    { versionNegotiation: { mode: era === 'modern' ? { pin: '2026-07-28' } : 'legacy' } },
  );
  cleanup.push(
    () => client.close(),
    () => server.close(),
  );
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const connection = serveStdio(() => server, { transport: serverTransport });
  cleanup.push(() => connection.close());
  await client.connect(clientTransport);
  return { client, start, status, search, getPage, logger };
}

function text(result: Awaited<ReturnType<Client['callTool']>>): string {
  const content = result.content as CallToolResult['content'];
  return content
    .filter((item) => item.type === 'text')
    .map((item) => item.text)
    .join('\n');
}

describe('MCP contract over the SDK in-memory transport', () => {
  it.each(['legacy', 'modern'] as const)(
    'executes documentation calls with defaults over the %s protocol',
    async (era) => {
      const { client, search, getPage } = await connect(era);
      expect(client.getProtocolEra()).toBe(era);

      const found = await client.callTool({
        name: 'vk_docs_search',
        arguments: { query: 'VKWebAppInit' },
      });
      expect(found.isError).not.toBe(true);
      expect(search).toHaveBeenCalledWith(
        { query: 'VKWebAppInit', lang: 'en', count: 10, offset: 0 },
        expect.any(AbortSignal),
      );

      const page = await client.callTool({
        name: 'vk_docs_get_page',
        arguments: { page_id: '/bridge/getting-started' },
      });
      expect(page.isError).not.toBe(true);
      expect(text(page)).toBe(markdown);
      expect(getPage).toHaveBeenCalledWith('bridge/getting-started', 'en', expect.any(AbortSignal));
    },
  );

  it('exposes the documentation and browser authorization tools', async () => {
    const { client, start, status } = await connect();
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'vk_auth_login',
      'vk_auth_status',
      'vk_docs_get_page',
      'vk_docs_search',
    ]);
    const byName = Object.fromEntries(tools.map((tool) => [tool.name, tool]));
    expect(byName.vk_docs_search?.annotations).toMatchObject({
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    });
    expect(byName.vk_docs_get_page?.annotations).toMatchObject({
      readOnlyHint: true,
      destructiveHint: false,
    });
    expect(byName.vk_auth_login?.annotations).toMatchObject({
      readOnlyHint: false,
      destructiveHint: false,
    });
    expect(byName.vk_auth_status?.annotations).toMatchObject({
      readOnlyHint: true,
      openWorldHint: false,
    });
    expect(byName.vk_auth_login?.description).toContain('authorizationUrl');
    expect(client.getInstructions()).not.toMatch(/[А-Яа-яЁё]/);
    for (const tool of tools) {
      expect(tool.title).not.toMatch(/[А-Яа-яЁё]/);
      expect(tool.description).not.toMatch(/[А-Яа-яЁё]/);
    }
    expect(start).not.toHaveBeenCalled();
    expect(status).not.toHaveBeenCalled();
  });

  it('applies search defaults and returns equivalent text and structured data', async () => {
    const { client, search } = await connect();
    const result = await client.callTool({
      name: 'vk_docs_search',
      arguments: { query: '  VKWebAppInit  ' },
    });
    expect(result.isError).not.toBe(true);
    expect(search).toHaveBeenCalledWith(
      { query: 'VKWebAppInit', lang: 'en', count: 10, offset: 0 },
      expect.any(AbortSignal),
    );
    expect(result.structuredContent).toEqual({ total_count: 1, items: searchResult.items });
    expect(JSON.parse(text(result))).toEqual(result.structuredContent);
  });

  it.each(['ru', 'en'] as const)(
    'passes explicit %s language and pagination unchanged',
    async (lang) => {
      const { client, search } = await connect();
      const args = { query: 'router', lang, count: 3, offset: 20 };
      await client.callTool({ name: 'vk_docs_search', arguments: args });
      expect(search).toHaveBeenCalledWith(args, expect.any(AbortSignal));
    },
  );

  it('returns Markdown without wrapping or altering it and defaults page language', async () => {
    const { client, getPage } = await connect();
    const result = await client.callTool({
      name: 'vk_docs_get_page',
      arguments: { page_id: ' /bridge/getting-started ' },
    });
    expect(result.isError).not.toBe(true);
    expect(text(result)).toBe(markdown);
    expect(getPage).toHaveBeenCalledWith('bridge/getting-started', 'en', expect.any(AbortSignal));
  });

  it.each(['ru', 'en'] as const)('preserves explicit %s page language', async (lang) => {
    const { client, getPage } = await connect();
    await client.callTool({
      name: 'vk_docs_get_page',
      arguments: { page_id: '/test', lang },
    });
    expect(getPage).toHaveBeenCalledWith('test', lang, expect.any(AbortSignal));
  });

  it.each(['legacy', 'modern'] as const)(
    'defaults both documentation domains to English regardless of URL language over the %s protocol',
    async (era) => {
      const { client, getPage } = await connect(era);
      for (const host of ['dev.vk.ru', 'dev.vk.com']) {
        for (const prefix of ['ru', 'en']) {
          const result = await client.callTool({
            name: 'vk_docs_get_page',
            arguments: { page_id: `https://${host}/${prefix}/method/appWidgets?from=docs#params` },
          });
          expect(result.isError).not.toBe(true);
          expect(text(result)).toBe(markdown);
          expect(getPage).toHaveBeenLastCalledWith(
            'method/appWidgets',
            'en',
            expect.any(AbortSignal),
          );
        }
      }
    },
  );

  it('reads a pasted Russian Bridge overview URL in English by default', async () => {
    const { client, getPage } = await connect();
    const result = await client.callTool({
      name: 'vk_docs_get_page',
      arguments: { page_id: 'https://dev.vk.com/ru/bridge/overview' },
    });
    expect(result.isError).not.toBe(true);
    expect(getPage).toHaveBeenCalledWith('bridge/overview', 'en', expect.any(AbortSignal));
  });

  it.each([
    { page_id: 'https://dev.vk.com/ru/method/apps.get', lang: 'en' },
    { page_id: 'https://dev.vk.ru/en/method/apps.get', lang: 'ru' },
    { page_id: '/ru/method/apps.get', lang: 'en' },
    { page_id: '/en/method/apps.get', lang: 'ru' },
  ] as const)('uses explicit $lang despite the prefix in $page_id', async (args) => {
    const { client, getPage } = await connect();
    const result = await client.callTool({ name: 'vk_docs_get_page', arguments: args });
    expect(result.isError).not.toBe(true);
    expect(getPage).toHaveBeenCalledWith('method/apps.get', args.lang, expect.any(AbortSignal));
  });

  it('accepts HTTP and protocol-relative documentation URLs', async () => {
    const { client, getPage } = await connect();
    for (const page_id of [
      'http://dev.vk.ru/en/method/apps.get',
      '//dev.vk.com/en/method/apps.get',
    ]) {
      const result = await client.callTool({ name: 'vk_docs_get_page', arguments: { page_id } });
      expect(result.isError).not.toBe(true);
      expect(getPage).toHaveBeenLastCalledWith('method/apps.get', 'en', expect.any(AbortSignal));
    }
  });

  it.each(['ru', 'en'])(
    'strips the %s prefix from a relative path while defaulting to English',
    async (prefix) => {
      const { client, getPage } = await connect();
      const result = await client.callTool({
        name: 'vk_docs_get_page',
        arguments: { page_id: ` /${prefix}/mini-apps/benefits/?from=docs#features ` },
      });
      expect(result.isError).not.toBe(true);
      expect(getPage).toHaveBeenCalledWith('mini-apps/benefits', 'en', expect.any(AbortSignal));
    },
  );

  it.each([
    'https://example.com/ru/method/apps.get',
    'https://dev.vk.com.example.com/ru/method/apps.get',
    'https://user:secret@dev.vk.ru/ru/method/apps.get',
    'https://dev.vk.ru:8080/ru/method/apps.get',
    'file:///ru/method/apps.get',
    'https://',
    'https://dev.vk.com/ru/?from=docs#top',
    '/ru/',
  ])('rejects invalid page input locally (%s)', async (page_id) => {
    const { client, getPage } = await connect();
    const result = await client.callTool({ name: 'vk_docs_get_page', arguments: { page_id } });
    expect(result.isError).toBe(true);
    expect(text(result)).toContain('documentation page path');
    expect(text(result)).not.toContain('user:secret');
    expect(getPage).not.toHaveBeenCalled();
  });

  it.each([
    ['vk_docs_search', { query: ' ' }],
    ['vk_docs_search', { query: 'VK', count: 0 }],
    ['vk_docs_search', { query: 'VK', count: 21 }],
    ['vk_docs_search', { query: 'VK', offset: -1 }],
    ['vk_docs_search', { query: 'VK', lang: 'xx' }],
    ['vk_docs_get_page', { page_id: '' }],
    ['vk_auth_status', { wait_seconds: 26 }],
    ['vk_auth_status', { wait_seconds: 0.5 }],
  ])('rejects invalid %s arguments before invoking services', async (name, args) => {
    const { client, search, getPage, status } = await connect();
    const result = await client.callTool({ name, arguments: args });
    expect(result.isError).toBe(true);
    expect(search).not.toHaveBeenCalled();
    expect(getPage).not.toHaveBeenCalled();
    expect(status).not.toHaveBeenCalled();
  });

  it('returns the browser URL, and passes status wait defaults and explicit waits', async () => {
    const { client, start, status } = await connect();
    const login = await client.callTool({ name: 'vk_auth_login', arguments: {} });
    expect(JSON.parse(text(login))).toMatchObject({
      status: 'pending',
      authorizationUrl: 'https://oauth.vk.ru/code_auth?code=public-challenge',
    });
    expect(start).toHaveBeenCalledOnce();
    await client.callTool({ name: 'vk_auth_status', arguments: {} });
    expect(status).toHaveBeenLastCalledWith(0, expect.any(AbortSignal));
    status.mockResolvedValue({ status: 'authorized', message: 'Готово.', testMode: false });
    const authorized = await client.callTool({
      name: 'vk_auth_status',
      arguments: { wait_seconds: 25 },
    });
    expect(status).toHaveBeenLastCalledWith(25, expect.any(AbortSignal));
    expect(authorized.isError).not.toBe(true);
    expect(JSON.parse(text(authorized))).toMatchObject({ status: 'authorized', testMode: false });
  });

  it.each(['failed', 'expired', 'cancelled'] as const)(
    'marks %s auth states as tool errors',
    async (state) => {
      const { client, status } = await connect();
      status.mockResolvedValue({
        status: state,
        message: 'Вход не завершён.',
        errorCode: 'ACCESS_DENIED',
        stage: 'code_auth_token',
      });
      const result = await client.callTool({ name: 'vk_auth_status', arguments: {} });
      expect(result.isError).toBe(true);
      expect(JSON.parse(text(result))).toMatchObject({
        status: state,
        errorCode: 'ACCESS_DENIED',
        stage: 'code_auth_token',
      });
    },
  );

  it('redacts untrusted auth exceptions', async () => {
    const { client, start, status } = await connect();
    const secret = 'access_token=private-secret device_id=private-device';
    start.mockRejectedValue(new Error(secret));
    status.mockRejectedValue(new Error(secret));
    for (const name of ['vk_auth_login', 'vk_auth_status']) {
      const result = await client.callTool({ name, arguments: {} });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).not.toContain('private-secret');
      expect(JSON.stringify(result)).not.toContain('private-device');
    }
  });

  it.each([
    [new AuthRequiredError(), 'AUTH_REQUIRED', 'vk_auth_login'],
    [new CredentialStoreError(), 'KEYCHAIN_ERROR', 'Keychain'],
    [new VkApiError(5), 'AUTH_REQUIRED', 'vk_auth_login'],
    [new VkApiError(3), 3, '3'],
    [new HiddenPageError(), 'HIDDEN_PAGE', 'unavailable'],
    [new VkHttpError('TIMEOUT'), 'TIMEOUT', 'timed out'],
    [new Error('access_token=private-secret'), 'UNKNOWN', 'try again'],
  ])(
    'maps a service failure to a safe result and diagnostic code (%s)',
    async (error, code, expectedText) => {
      const { client, getPage, logger } = await connect();
      getPage.mockRejectedValue(error);
      const result = await client.callTool({
        name: 'vk_docs_get_page',
        arguments: { page_id: '/test' },
      });
      expect(result.isError).toBe(true);
      expect(text(result)).toContain(expectedText);
      expect(JSON.stringify(result)).not.toContain('private-secret');
      expect(JSON.stringify(logger.error.mock.calls)).not.toContain('private-secret');
      expect(logger.error).toHaveBeenCalledWith('Documentation tool failed.', {
        tool: 'vk_docs_get_page',
        code,
      });
    },
  );
});
