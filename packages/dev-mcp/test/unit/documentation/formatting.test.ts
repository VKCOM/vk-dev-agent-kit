import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import type { DocPageResponse, DocSearchResponse } from '@contracts';
import {
  HiddenPageError,
  mapSearchResponse,
  normalizePagePath,
  renderPageMarkdown,
} from '../../../src/services/DocumentationService/documentation.js';

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../fixtures');

function loadFixture<T>(name: string): T {
  return JSON.parse(readFileSync(path.join(fixturesDir, name), 'utf-8')) as T;
}

describe('normalizePagePath', () => {
  it('adds a single leading slash regardless of input', () => {
    expect(normalizePagePath('games/development/api-calls')).toBe('/games/development/api-calls');
    expect(normalizePagePath('/games/development/api-calls')).toBe('/games/development/api-calls');
    expect(normalizePagePath('//method/apps.addSnippet')).toBe('/method/apps.addSnippet');
  });
});

describe('mapSearchResponse', () => {
  const fixture = loadFixture<DocSearchResponse>('search-response.json');

  it('maps every visible item with a working page_id and public url', () => {
    const outcome = mapSearchResponse(fixture);

    expect(outcome.totalCount).toBe(5);
    expect(outcome.items).toHaveLength(3);

    const navigation = outcome.items[0];
    expect(navigation).toMatchObject({
      title: 'Библиотеки | vk-mini-apps-router | Навигация в приложении',
      page_id: '/libraries/router/navigation',
      url: 'https://dev.vk.ru/libraries/router/navigation',
    });
    expect(navigation!.snippet).toContain('роутера');
  });

  it('flattens missing search_fragments (VK returns [] instead of {})', () => {
    const outcome = mapSearchResponse(fixture);
    const withoutFragments = outcome.items.find(
      (item) => item.page_id === '/libraries/router/reference/hooks/useFirstPageCheck',
    );
    expect(withoutFragments?.snippet).toBe('');
  });

  it('keeps string title fragments intact instead of spreading their characters', () => {
    const outcome = mapSearchResponse(fixture);
    const titleFragment = fixture.items.find(
      (entry) =>
        typeof entry.search_fragments === 'object' &&
        !Array.isArray(entry.search_fragments) &&
        typeof entry.search_fragments?.title === 'string',
    );
    expect(titleFragment).toBeDefined();
    const mapped = outcome.items.find((entry) => entry.title === titleFragment!.title);
    const fragment = titleFragment!.search_fragments;
    if (!fragment || Array.isArray(fragment)) throw new Error('Expected title fragments');
    expect(mapped?.snippet).toContain(String(fragment.title));
  });

  it('filters out hidden items entirely', () => {
    const withHiddenItem: DocSearchResponse = {
      ...fixture,
      items: fixture.items.map((item, index) =>
        index === 0 ? { ...item, is_hidden: true } : item,
      ),
    };

    const outcome = mapSearchResponse(withHiddenItem);

    expect(outcome.items).toHaveLength(2);
    expect(outcome.items.some((item) => item.page_id === '/libraries/router/navigation')).toBe(
      false,
    );
  });
});

describe('renderPageMarkdown — article', () => {
  const fixture = loadFixture<DocPageResponse>('page-article.json');

  it('renders the article text as-is since it already starts with a heading', () => {
    const markdown = renderPageMarkdown(fixture.page.contents);
    expect(markdown.startsWith('# API-вызовы в играх')).toBe(true);
    expect(markdown).toContain('VKWebAppGetConfig');
  });
});

describe('renderPageMarkdown — method', () => {
  const fixture = loadFixture<DocPageResponse>('page-method.json');

  it('defaults generated presentation labels to English', () => {
    const markdown = renderPageMarkdown(fixture.page.contents);

    expect(markdown).toContain('## Parameters');
    expect(markdown).toContain('| Name | Type | Required | Description |');
    expect(markdown).not.toContain('## Параметры');
    expect(markdown).toContain('| --- | --- | --- | --- |');
    expect(markdown).not.toContain('Default: .');
    expect(markdown).toContain(fixture.page.contents.text.trim());
  });

  it('renders title, description, params table, errors table and result section', () => {
    const markdown = renderPageMarkdown(fixture.page.contents, 'ru');

    expect(markdown.startsWith('# apps.addSnippet')).toBe(true);
    expect(markdown).toContain('## Параметры');
    expect(markdown).toContain('| `snippet_id` | integer | нет |');
    expect(markdown).toContain('## Ошибки');
    expect(markdown).toContain('| 11003 | Empty filter params |');
    expect(markdown).toContain('## Результат');
    expect(markdown).toContain('my_snippet_id');
    expect(markdown).toContain('| --- | --- | --- | --- |');
    expect(markdown).not.toContain('По умолчанию: .');
  });

  it('preserves common parameter guidance and defaults while escaping table separators', () => {
    const contents = fixture.page.contents;
    if (contents.type !== 'method') throw new Error('Expected a method fixture');
    const markdown = renderPageMarkdown(
      {
        ...contents,
        params_common_description: 'Общие требования к параметрам',
        params: [
          {
            name: 'mode',
            type: 'a | b',
            is_required: false,
            description: 'Первая\nвторая | часть',
            default_value: 'a',
          },
        ],
        errors: [{ title: '1 | 2', description: 'Ошибка | ответ' }],
      },
      'ru',
    );
    expect(markdown).toContain('Общие требования к параметрам');
    expect(markdown).toContain(
      '| `mode` | a \\| b | нет | Первая вторая \\| часть По умолчанию: a. |',
    );
    expect(markdown).toContain('| 1 \\| 2 | Ошибка \\| ответ |');
  });

  it('uses English labels for an English request without translating provider content', () => {
    const contents = fixture.page.contents;
    if (contents.type !== 'method') {
      throw new Error('Expected a method fixture');
    }

    const sourceText = '## Provider heading\n\nИсходный текст API остаётся без перевода.';
    const markdown = renderPageMarkdown(
      {
        ...contents,
        text: sourceText,
        params: [
          {
            name: 'mode',
            type: 'string',
            is_required: true,
            description: 'Original parameter description',
            default_value: 'compact',
          },
        ],
        errors: [{ title: '42', description: 'Original error description' }],
        result_description: 'Original response description',
      },
      'en',
    );

    expect(markdown).toContain(sourceText);
    expect(markdown).toContain('## Parameters\n\n| Name | Type | Required | Description |');
    expect(markdown).toContain(
      '| `mode` | string | yes | Original parameter description Default: compact. |',
    );
    expect(markdown).toContain('## Errors\n\n| Code | Description |');
    expect(markdown).toContain('## Result\n\nOriginal response description');
    expect(markdown).not.toContain('## Параметры');
    expect(markdown).not.toContain('По умолчанию:');
  });
});

describe('renderPageMarkdown — moved pages', () => {
  it.each([
    ['en', 'This page has moved. Current location'],
    ['ru', 'Страница перемещена, актуальный адрес'],
  ])('localizes the notice for %s without changing the target', (language, notice) => {
    const fixture = loadFixture<DocPageResponse>('page-article.json');
    const contents = { ...fixture.page.contents, redirect_to: '/new/path' };

    const markdown = renderPageMarkdown(contents, language);

    expect(markdown).toContain(`> ${notice}: \`/new/path\``);
    expect(markdown).toContain(contents.text.trim());
  });
});

describe('renderPageMarkdown — hidden pages', () => {
  it('throws HiddenPageError instead of returning any content', () => {
    const fixture = loadFixture<DocPageResponse>('page-article.json');
    const hidden = { ...fixture.page.contents, is_hidden: true };

    expect(() => renderPageMarkdown(hidden)).toThrow(HiddenPageError);
  });
});
