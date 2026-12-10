import type { Logger } from '../LogService/LogService.js';
import type { LoginStage } from '@contracts';
import type { JsonHttpClient } from './JsonHttpClient.js';

export interface ApiServiceOptions extends JsonHttpClientOptions {
  apiHost: string;
  apiVersion: string;
  headers?: Record<string, string>;
  clientId?: number;
  now?: () => number;
}

export interface AuthTokenResponse {
  accessToken: string;
  expiresIn: number | null;
}

export type CodeAuthChallengeResult =
  | {
      status: 'pending';
      authorizationUrl: string;
      deviceId: string;
      expiresAt?: number;
    }
  | {
      status: 'authorized';
      token: AuthTokenResponse;
    };

export type CodeAuthorizationResult =
  | {
      status: 'pending';
      pollIntervalMs: number;
    }
  | {
      status: 'authorized';
      token: AuthTokenResponse;
    };

export interface JsonRequest {
  operation: string;
  url: URL;
  init?: Omit<RequestInit, 'signal' | 'redirect'>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface JsonResponse {
  ok: boolean;
  status: number;
  body: unknown;
}

export type JsonTransport = Pick<JsonHttpClient, 'request'>;

export interface JsonHttpClientOptions {
  timeoutMs: number;
  fetch?: typeof globalThis.fetch;
  logger?: Pick<Logger, 'debug'>;
}

export interface DocumentationApiOptions {
  apiHost: string;
  apiVersion: string;
  headers?: Record<string, string>;
}

export interface CodeAuthOptions {
  clientId?: number;
  now?: () => number;
}

export type CodeAuthStage = Extract<LoginStage, 'get_auth_code' | 'code_auth_token'>;
export type JsonObject = Record<string, unknown>;

export interface CodeProtocolResponse {
  payload: JsonObject;
  errorCode?: string;
}

export type VkHttpErrorCode =
  'TIMEOUT' | 'ABORTED' | 'NETWORK_ERROR' | 'HTTP_ERROR' | 'INVALID_RESPONSE';
