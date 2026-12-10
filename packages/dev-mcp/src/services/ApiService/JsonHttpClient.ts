import { VkHttpError } from './errors.js';
import type { JsonHttpClientOptions, JsonRequest, JsonResponse } from './types.js';
import { validateRequestTimeout } from './utils/requestTimeout.js';

export class JsonHttpClient {
  private readonly defaultTimeoutMs: number;
  private readonly fetchRequest: typeof globalThis.fetch;
  private readonly logger: JsonHttpClientOptions['logger'];

  constructor(options: JsonHttpClientOptions) {
    validateRequestTimeout(options.timeoutMs);
    this.defaultTimeoutMs = options.timeoutMs;
    this.fetchRequest = options.fetch ?? globalThis.fetch;
    this.logger = options.logger;
  }

  async request(request: JsonRequest): Promise<JsonResponse> {
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;
    validateRequestTimeout(timeoutMs);

    if (request.signal?.aborted) {
      throw new VkHttpError('ABORTED');
    }

    const controller = new AbortController();
    const listenerLifetime = new AbortController();
    let timedOut = false;
    const createAbortError = () => new VkHttpError(timedOut ? 'TIMEOUT' : 'ABORTED');

    const interrupted = new Promise<never>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(createAbortError()), {
        once: true,
        signal: listenerLifetime.signal,
      });
    });

    request.signal?.addEventListener('abort', () => controller.abort(), {
      once: true,
      signal: listenerLifetime.signal,
    });

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      return await Promise.race([this.fetchJsonResponse(request, controller.signal), interrupted]);
    } catch (error) {
      if (controller.signal.aborted) {
        throw createAbortError();
      }

      if (error instanceof VkHttpError) {
        throw error;
      }

      throw new VkHttpError('NETWORK_ERROR');
    } finally {
      clearTimeout(timer);
      listenerLifetime.abort();
    }
  }

  private async fetchJsonResponse(
    request: JsonRequest,
    signal: AbortSignal,
  ): Promise<JsonResponse> {
    this.logger?.debug('API request', { operation: request.operation });

    const response = await this.fetchRequest(request.url.toString(), {
      ...request.init,
      redirect: 'error',
      signal,
    });

    this.logger?.debug('API response', {
      operation: request.operation,
      status: response.status,
    });

    return {
      ok: response.ok,
      status: response.status,
      body: await this.readJsonBody(response),
    };
  }

  private async readJsonBody(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      if (!response.ok) {
        throw new VkHttpError('HTTP_ERROR', response.status);
      }

      throw new VkHttpError('INVALID_RESPONSE');
    }
  }
}
