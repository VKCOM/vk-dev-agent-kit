import type { ApiService } from '../ApiService/ApiService.js';
import type { AuthService } from '../AuthService/AuthService.js';
import type { SearchDocumentationParams, SearchOutcome } from '@contracts';
import { mapSearchResponse, renderPageMarkdown } from './documentation.js';

type DocumentationApi = Pick<ApiService, 'searchDocumentation' | 'getDocumentationPage'>;
type DocumentationAuth = Pick<AuthService, 'withAccessToken'>;

export class DocumentationService {
  constructor(
    private readonly auth: DocumentationAuth,
    private readonly api: DocumentationApi,
  ) {}

  async search(params: SearchDocumentationParams, signal?: AbortSignal): Promise<SearchOutcome> {
    const response = await this.auth.withAccessToken((accessToken) => {
      return this.api.searchDocumentation(params, accessToken, signal);
    });

    return mapSearchResponse(response);
  }

  async getPage(page: string, language: string, signal?: AbortSignal): Promise<string> {
    const response = await this.auth.withAccessToken((accessToken) => {
      return this.api.getDocumentationPage(page, language, accessToken, signal);
    });

    return renderPageMarkdown(response.page.contents, language);
  }
}
