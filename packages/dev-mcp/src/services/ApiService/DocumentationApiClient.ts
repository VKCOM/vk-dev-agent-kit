import type { DocPageResponse, DocSearchResponse, SearchDocumentationParams } from '@contracts';
import { docPageResponseSchema, docSearchResponseSchema } from './documentationSchemas.js';
import type { DocumentationApiOptions, JsonTransport } from './types.js';
import { decodeVkResponse, validateDocumentationResponse } from './utils/responseValidation.js';
import { parseServiceUrl } from './utils/serviceUrl.js';

export class DocumentationApiClient {
  private readonly apiHost: URL;
  private readonly apiVersion: string;
  private readonly headers: Record<string, string>;

  constructor(
    private readonly http: JsonTransport,
    options: DocumentationApiOptions,
  ) {
    this.apiHost = parseServiceUrl(options.apiHost);
    this.apiVersion = options.apiVersion;
    this.headers = { ...options.headers };
  }

  async search(
    params: SearchDocumentationParams,
    accessToken: string,
    signal?: AbortSignal,
  ): Promise<DocSearchResponse> {
    const response = await this.callMethod('documentation.search', params, accessToken, signal);

    return validateDocumentationResponse(response, docSearchResponseSchema);
  }

  async getPage(
    page: string,
    lang: string,
    accessToken: string,
    signal?: AbortSignal,
  ): Promise<DocPageResponse> {
    const response = await this.callMethod(
      'documentation.getPage',
      { page, lang },
      accessToken,
      signal,
    );

    return validateDocumentationResponse(response, docPageResponseSchema);
  }

  private async callMethod(
    method: string,
    params: object,
    accessToken: string,
    signal?: AbortSignal,
  ): Promise<unknown> {
    const url = new URL(method, this.apiHost);
    url.searchParams.set('v', this.apiVersion);

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, String(value));
    }

    const response = await this.http.request({
      operation: method,
      url,
      signal,
      init: { headers: this.createHeaders(accessToken) },
    });

    return decodeVkResponse(response);
  }

  private createHeaders(accessToken: string): Record<string, string> {
    const headers = new Headers(this.headers);
    headers.set('authorization', `Bearer ${accessToken}`);

    return Object.fromEntries(headers.entries());
  }
}
