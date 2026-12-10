import type { VkHttpErrorCode } from './types.js';

export class VkApiError extends Error {
  constructor(readonly code: number) {
    super(`VK API error ${code}`);
    this.name = 'VkApiError';
  }
}

export class VkHttpError extends Error {
  constructor(
    readonly code: VkHttpErrorCode,
    readonly status?: number,
  ) {
    super(VkHttpError.messageFor(code, status));
    this.name = 'VkHttpError';
  }

  private static messageFor(code: VkHttpErrorCode, status?: number): string {
    if (code === 'HTTP_ERROR') {
      return `VK API returned HTTP ${status ?? 'error'}`;
    }

    const messages: Record<Exclude<VkHttpErrorCode, 'HTTP_ERROR'>, string> = {
      TIMEOUT: 'VK API request timed out',
      ABORTED: 'VK API request was cancelled',
      NETWORK_ERROR: 'Could not reach VK API',
      INVALID_RESPONSE: 'VK API returned an unexpected response',
    };

    return messages[code];
  }
}

export class DocumentationResponseError extends VkHttpError {
  constructor() {
    super('INVALID_RESPONSE');
    this.name = 'DocumentationResponseError';
  }
}
