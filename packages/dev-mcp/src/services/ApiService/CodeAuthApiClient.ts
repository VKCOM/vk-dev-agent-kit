import { LoginError } from '../AuthService/errors.js';
import { describeAuthRequestFailure } from './utils/authResponse.js';
import {
  AUTH_POLL_INTERVAL_MS,
  DEFAULT_AUTH_CLIENT_ID,
  CODE_AUTH_OAUTH_URL,
  CODE_AUTH_REQUEST_TIMEOUT_MS,
  SLOW_AUTH_POLL_INTERVAL_MS,
} from './constants.js';
import type { JsonResponse, JsonTransport } from './types.js';
import { CodeAuthDecoder } from './CodeAuthDecoder.js';
import type {
  CodeAuthChallengeResult,
  CodeAuthorizationResult,
  CodeAuthOptions,
  CodeAuthStage,
  CodeProtocolResponse,
} from './types.js';

export class CodeAuthApiClient {
  private readonly clientId: number;
  private readonly decoder: CodeAuthDecoder;

  constructor(
    private readonly http: JsonTransport,
    options: CodeAuthOptions,
  ) {
    this.clientId = options.clientId ?? DEFAULT_AUTH_CLIENT_ID;
    this.decoder = new CodeAuthDecoder(options.now ?? Date.now);
  }

  async requestChallenge(signal?: AbortSignal): Promise<CodeAuthChallengeResult> {
    this.validateApplication();
    const { payload, errorCode } = await this.requestProtocol(
      'get_auth_code',
      { scope: 'offline' },
      signal,
    );

    if (errorCode) {
      throw new LoginError(errorCode, 'get_auth_code');
    }

    if ('access_token' in payload) {
      return { status: 'authorized', token: this.decoder.decodeToken(payload, 'get_auth_code') };
    }

    const { authCode, deviceId, expiresAt } = this.decoder.decodeChallenge(payload);

    return {
      status: 'pending',
      authorizationUrl: this.createAuthorizationUrl(authCode),
      deviceId,
      ...(expiresAt === undefined ? {} : { expiresAt }),
    };
  }

  async pollAuthorization(
    deviceId: string,
    signal?: AbortSignal,
    timeoutMs = CODE_AUTH_REQUEST_TIMEOUT_MS,
  ): Promise<CodeAuthorizationResult> {
    const { payload, errorCode } = await this.requestProtocol(
      'code_auth_token',
      { device_id: deviceId },
      signal,
      timeoutMs,
    );

    if (errorCode === 'authorization_pending' || errorCode === 'slow_down') {
      const pollIntervalMs =
        errorCode === 'slow_down' ? SLOW_AUTH_POLL_INTERVAL_MS : AUTH_POLL_INTERVAL_MS;
      return { status: 'pending', pollIntervalMs };
    }

    if (errorCode) {
      throw new LoginError(errorCode, 'code_auth_token');
    }

    return { status: 'authorized', token: this.decoder.decodeToken(payload, 'code_auth_token') };
  }

  private async requestProtocol(
    stage: CodeAuthStage,
    params: Record<string, string>,
    signal?: AbortSignal,
    timeoutMs = CODE_AUTH_REQUEST_TIMEOUT_MS,
  ): Promise<CodeProtocolResponse> {
    let response: JsonResponse;

    try {
      response = await this.http.request({
        operation: stage,
        url: this.createRequestUrl(stage, params),
        signal,
        timeoutMs,
      });
    } catch (error) {
      throw describeAuthRequestFailure(error, stage);
    }

    return this.decoder.decodeResponse(response, stage);
  }

  private createRequestUrl(stage: CodeAuthStage, params: Record<string, string>): URL {
    const url = new URL(stage, CODE_AUTH_OAUTH_URL);
    url.search = new URLSearchParams({ ...params, client_id: String(this.clientId) }).toString();

    return url;
  }

  private createAuthorizationUrl(authCode: string): string {
    const url = new URL('code_auth', CODE_AUTH_OAUTH_URL);
    url.search = new URLSearchParams({ stage: 'check', code: authCode, revoke: '1' }).toString();

    return url.href;
  }

  private validateApplication(): void {
    if (!Number.isSafeInteger(this.clientId) || this.clientId <= 0) {
      throw new LoginError('INVALID_CLIENT_ID', 'get_auth_code');
    }
  }
}
