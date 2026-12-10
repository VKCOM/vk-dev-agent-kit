import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService, AuthRequiredError } from '../../../src/services/AuthService/AuthService.js';
import { DocumentationService, HiddenPageError } from '@services/DocumentationService';
import type { ApiService } from '@services/ApiService';
import type { LoginFlow } from '@services/AuthService';
import { AccessTokenManager } from '../../../src/services/AuthService/credentials/AccessTokenManager.js';
import { VkApiError } from '../../../src/services/ApiService/errors.js';
import {
  docPageResponseSchema,
  docSearchResponseSchema,
} from '../../../src/services/ApiService/documentationSchemas.js';
import { MemoryCredentialStore } from '../../support/authHarness.js';

const searchFixture = docSearchResponseSchema.parse(
  JSON.parse(readFileSync(new URL('../../fixtures/search-response.json', import.meta.url), 'utf8')),
);
const pageFixture = docPageResponseSchema.parse(
  JSON.parse(readFileSync(new URL('../../fixtures/page-article.json', import.meta.url), 'utf8')),
);
const methodFixture = docPageResponseSchema.parse(
  JSON.parse(readFileSync(new URL('../../fixtures/page-method.json', import.meta.url), 'utf8')),
);
const searchParams = { query: 'роутер', lang: 'ru', count: 10, offset: 0 };
const credentialProfile = 'code:54795792';

function serviceSetup(authorized = true) {
  const store = new MemoryCredentialStore();
  if (authorized) {
    store.record = {
      schemaVersion: 1,
      profile: credentialProfile,
      accessToken: 'fixture-secret',
      expiresAt: null,
      obtainedAt: Date.now(),
    };
  }

  const tokens = new AccessTokenManager(store, { profile: credentialProfile });
  const flow: LoginFlow = {
    start: vi.fn().mockResolvedValue({ status: 'unauthorized', message: 'No login attempt' }),
    status: vi.fn().mockResolvedValue({ status: 'unauthorized', message: 'No login attempt' }),
    cancel: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
  const auth = new AuthService(tokens, flow);
  const api = {
    searchDocumentation: vi
      .fn<ApiService['searchDocumentation']>()
      .mockResolvedValue(searchFixture),
    getDocumentationPage: vi
      .fn<ApiService['getDocumentationPage']>()
      .mockResolvedValue(pageFixture),
  };

  return { store, auth, api, service: new DocumentationService(auth, api) };
}

describe('DocumentationService', () => {
  it('blocks documentation calls locally when no credential is available', async () => {
    const { api, service } = serviceSetup(false);

    await expect(service.search(searchParams)).rejects.toBeInstanceOf(AuthRequiredError);
    await expect(service.getPage('/path', 'ru')).rejects.toBeInstanceOf(AuthRequiredError);

    expect(api.searchDocumentation).not.toHaveBeenCalled();
    expect(api.getDocumentationPage).not.toHaveBeenCalled();
  });

  it('maps search results to public fields and removes hidden entries', async () => {
    const { api, service } = serviceSetup();
    const searchResponse = structuredClone(searchFixture);
    searchResponse.items[0]!.is_hidden = true;
    api.searchDocumentation.mockResolvedValue(searchResponse);

    const result = await service.search(searchParams);

    expect(result.totalCount).toBe(5);
    expect(result.items).toHaveLength(2);
    expect(result.items[0]?.page_id).toMatch(/^\//);
    expect(result.items[0]?.url).toMatch(/^https:\/\/dev\.vk\.ru\//);
    expect(JSON.stringify(result)).not.toContain('fixture-secret');
    expect(api.searchDocumentation).toHaveBeenCalledWith(searchParams, 'fixture-secret', undefined);
  });

  it('renders an article as Markdown', async () => {
    const { api, service } = serviceSetup();

    await expect(service.getPage('/games/development/api-calls', 'ru')).resolves.toContain(
      'VKWebAppGetConfig',
    );

    expect(api.getDocumentationPage).toHaveBeenCalledWith(
      '/games/development/api-calls',
      'ru',
      'fixture-secret',
      undefined,
    );
  });

  it.each([
    ['en', '## Parameters', '| Name | Type | Required | Description |'],
    ['ru', '## Параметры', '| Имя | Тип | Обязателен | Описание |'],
  ])(
    'uses the requested %s language for both the API and generated Markdown',
    async (language, title, headers) => {
      const { api, service } = serviceSetup();
      api.getDocumentationPage.mockResolvedValue(methodFixture);

      const markdown = await service.getPage('/method/apps.addSnippet', language);

      expect(api.getDocumentationPage).toHaveBeenCalledWith(
        '/method/apps.addSnippet',
        language,
        'fixture-secret',
        undefined,
      );
      expect(markdown).toContain(title);
      expect(markdown).toContain(headers);
      expect(markdown).toContain(methodFixture.page.contents.text.trim());
    },
  );

  it('never renders hidden page content', async () => {
    const { api, service } = serviceSetup();
    const hiddenPage = structuredClone(pageFixture);
    hiddenPage.page.contents.is_hidden = true;
    api.getDocumentationPage.mockResolvedValue(hiddenPage);

    await expect(service.getPage('/path', 'ru')).rejects.toBeInstanceOf(HiddenPageError);
  });

  it('forwards cancellation to both API operations', async () => {
    const { api, service } = serviceSetup();
    const controller = new AbortController();

    await service.search(searchParams, controller.signal);
    await service.getPage('/path', 'en', controller.signal);

    expect(api.searchDocumentation).toHaveBeenCalledWith(
      searchParams,
      'fixture-secret',
      controller.signal,
    );
    expect(api.getDocumentationPage).toHaveBeenCalledWith(
      '/path',
      'en',
      'fixture-secret',
      controller.signal,
    );
  });

  it('passes a safe API failure to its caller without discarding an unrelated credential', async () => {
    const { store, api, service } = serviceSetup();
    const failure = new VkApiError(3);
    api.searchDocumentation.mockRejectedValue(failure);

    await expect(service.search(searchParams)).rejects.toBe(failure);

    expect(store.record?.accessToken).toBe('fixture-secret');
    expect(store.delete).not.toHaveBeenCalled();
  });
});
