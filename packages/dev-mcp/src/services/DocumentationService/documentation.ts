import type {
  DocArticleContents,
  DocMethodContents,
  DocPageContents,
  DocSearchItem,
  DocSearchResponse,
  SearchOutcome,
} from '@contracts';
import { getDocumentationLabels, type DocumentationLabels } from './labels.js';
import { renderMarkdownTable } from './markdownTable.js';
import { ERROR_TABLE_COLUMNS, PARAMETER_TABLE_COLUMNS } from './tableColumns.js';

const LEADING_SLASHES_PATTERN = /^\/+/;
const DOCUMENTATION_ORIGIN = 'https://dev.vk.ru';

export function normalizePagePath(rawPath: string): string {
  return `/${rawPath.trim().replace(LEADING_SLASHES_PATTERN, '')}`;
}

function asFragmentList(fragments: string | string[] | undefined): string[] {
  if (fragments === undefined) {
    return [];
  }

  if (Array.isArray(fragments)) {
    return fragments;
  }

  return [fragments];
}

function renderSearchSnippet(fragments: DocSearchItem['search_fragments']): string {
  if (!fragments || Array.isArray(fragments)) {
    return '';
  }

  const titleFragments = asFragmentList(fragments.title);
  const contentFragments = asFragmentList(fragments.content);

  return [...titleFragments, ...contentFragments].join(' … ');
}

export function mapSearchResponse(response: DocSearchResponse): SearchOutcome {
  const visibleItems = response.items.filter((item) => !item.is_hidden);

  return {
    totalCount: response.total_count,
    items: visibleItems.map((item) => ({
      title: item.title,
      description: item.description,
      page_id: normalizePagePath(item.url),
      url: `${DOCUMENTATION_ORIGIN}${normalizePagePath(item.url)}`,
      snippet: renderSearchSnippet(item.search_fragments),
    })),
  };
}

export class HiddenPageError extends Error {
  constructor() {
    super('Page is unavailable.');
    this.name = 'HiddenPageError';
  }
}

function renderParametersTable(
  parameters: DocMethodContents['params'],
  labels: DocumentationLabels,
): string {
  const table = renderMarkdownTable(parameters, PARAMETER_TABLE_COLUMNS, labels);

  return table ? `## ${labels.sections.parameters}\n\n${table}` : '';
}

function renderErrorsTable(
  errors: DocMethodContents['errors'],
  labels: DocumentationLabels,
): string {
  const table = renderMarkdownTable(errors, ERROR_TABLE_COLUMNS, labels);

  return table ? `## ${labels.sections.errors}\n\n${table}` : '';
}

function renderResultDescription(
  description: string | undefined,
  labels: DocumentationLabels,
): string {
  if (!description?.trim()) {
    return '';
  }

  return `## ${labels.sections.result}\n\n${description.trim()}`;
}

function renderMethodMarkdown(contents: DocMethodContents, labels: DocumentationLabels): string {
  const sections = [
    `# ${contents.title}`,
    contents.description.trim(),
    contents.text.trim(),
    contents.params_common_description?.trim() ?? '',
    renderParametersTable(contents.params, labels),
    renderErrorsTable(contents.errors, labels),
    renderResultDescription(contents.result_description, labels),
  ];

  return sections.filter((section) => section.length > 0).join('\n\n');
}

function renderArticleMarkdown(contents: DocArticleContents): string {
  const text = contents.text.trim();

  if (text.startsWith('#')) {
    return text;
  }

  return `# ${contents.title}\n\n${text}`;
}

export function renderPageMarkdown(contents: DocPageContents, language = 'en'): string {
  if (contents.is_hidden) {
    throw new HiddenPageError();
  }

  const labels = getDocumentationLabels(language);
  const body =
    contents.type === 'method'
      ? renderMethodMarkdown(contents, labels)
      : renderArticleMarkdown(contents);

  if (contents.redirect_to) {
    return `> ${labels.movedPage}: \`${contents.redirect_to}\`\n\n${body}`;
  }

  return body;
}
