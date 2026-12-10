import type { DocPageResponse, DocSearchResponse, SearchDocumentationParams } from '@contracts';
import { DocumentationApiClient } from './DocumentationApiClient.js';
import { JsonHttpClient } from './JsonHttpClient.js';
import { CodeAuthApiClient } from './CodeAuthApiClient.js';
import type {
  ApiServiceOptions,
  CodeAuthChallengeResult,
  CodeAuthorizationResult,
} from './types.js';

export class ApiService {
  private readonly documentation: DocumentationApiClient;
  private readonly codeAuth: CodeAuthApiClient;

  constructor(options: ApiServiceOptions) {
    const http = new JsonHttpClient({
      timeoutMs: options.timeoutMs,
      fetch: options.fetch,
      logger: options.logger,
    });
    this.documentation = new DocumentationApiClient(http, {
      apiHost: options.apiHost,
      apiVersion: options.apiVersion,
      headers: options.headers,
    });
    this.codeAuth = new CodeAuthApiClient(http, {
      clientId: options.clientId,
      now: options.now,
    });
  }

  searchDocumentation(
    params: SearchDocumentationParams,
    accessToken: string,
    signal?: AbortSignal,
  ): Promise<DocSearchResponse> {
    return this.documentation.search(params, accessToken, signal);
  }

  getDocumentationPage(
    page: string,
    lang: string,
    accessToken: string,
    signal?: AbortSignal,
  ): Promise<DocPageResponse> {
    return this.documentation.getPage(page, lang, accessToken, signal);
  }

  requestAuthChallenge(signal?: AbortSignal): Promise<CodeAuthChallengeResult> {
    return this.codeAuth.requestChallenge(signal);
  }

  pollAuthorization(
    deviceId: string,
    signal?: AbortSignal,
    timeoutMs?: number,
  ): Promise<CodeAuthorizationResult> {
    return this.codeAuth.pollAuthorization(deviceId, signal, timeoutMs);
  }
}
