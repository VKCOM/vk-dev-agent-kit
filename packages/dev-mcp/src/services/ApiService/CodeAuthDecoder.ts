import { LoginError } from '../AuthService/errors.js';
import { isValidTokenLifetime } from './utils/authResponse.js';
import {
  DECIMAL_DIGITS,
  KNOWN_OAUTH_ERRORS,
  MAX_DATE_TIMESTAMP_MS,
  MILLISECONDS_PER_SECOND,
} from './constants.js';
import type { JsonResponse } from './types.js';
import { accessTokenSchema, authIdentifierSchema, jsonObjectSchema } from './schemas.js';
import type {
  AuthTokenResponse,
  CodeAuthStage,
  JsonObject,
  CodeProtocolResponse,
} from './types.js';

export class CodeAuthDecoder {
  constructor(private readonly now: () => number) {}

  decodeResponse(response: JsonResponse, stage: CodeAuthStage): CodeProtocolResponse {
    const body = jsonObjectSchema.safeParse(response.body);

    if (!body.success) {
      throw new LoginError('INVALID_RESPONSE', stage);
    }

    const awaitingConsent =
      stage === 'code_auth_token' &&
      body.data.error === 'invalid_request' &&
      body.data.error_description === 'auth for this device_id has not been approved yet';
    const errorCode = awaitingConsent
      ? 'authorization_pending'
      : this.readErrorCode(body.data.error);

    if (!response.ok && !errorCode) {
      throw new LoginError(`HTTP_${response.status}`, stage);
    }

    const nestedPayload = jsonObjectSchema.safeParse(body.data.response);
    const payload = nestedPayload.success ? nestedPayload.data : body.data;

    return { payload, errorCode };
  }

  decodeChallenge(payload: JsonObject): {
    authCode: string;
    deviceId: string;
    expiresAt?: number;
  } {
    const authCode = authIdentifierSchema.safeParse(payload.auth_code);
    const deviceId = authIdentifierSchema.safeParse(payload.device_id);

    if (!authCode.success || !deviceId.success) {
      throw new LoginError('INVALID_RESPONSE', 'get_auth_code');
    }

    const expiresAt = this.decodeChallengeExpiry(payload.expires_in);
    return {
      authCode: authCode.data,
      deviceId: deviceId.data,
      ...(expiresAt === undefined ? {} : { expiresAt }),
    };
  }

  private decodeChallengeExpiry(rawExpiry: unknown): number | undefined {
    if (rawExpiry === undefined) {
      return undefined;
    }

    const seconds =
      typeof rawExpiry === 'string' && DECIMAL_DIGITS.test(rawExpiry)
        ? Number(rawExpiry)
        : rawExpiry;
    if (
      typeof seconds !== 'number' ||
      !Number.isSafeInteger(seconds) ||
      seconds <= 0 ||
      seconds * MILLISECONDS_PER_SECOND > MAX_DATE_TIMESTAMP_MS
    ) {
      throw new LoginError('INVALID_EXPIRY', 'get_auth_code');
    }

    const expiresAt = seconds * MILLISECONDS_PER_SECOND;
    if (expiresAt <= this.now()) {
      throw new LoginError('expired_token', 'get_auth_code');
    }

    return expiresAt;
  }

  decodeToken(payload: JsonObject, stage: CodeAuthStage): AuthTokenResponse {
    if (payload.access_token === null) {
      throw new LoginError('access_denied', stage);
    }

    const accessToken = accessTokenSchema.safeParse(payload.access_token);

    if (!accessToken.success) {
      throw new LoginError('INVALID_RESPONSE', stage);
    }

    return {
      accessToken: accessToken.data,
      expiresIn: this.decodeLifetime(payload.expires_in, stage),
    };
  }

  private readErrorCode(error: unknown): string | undefined {
    if (error === undefined || error === null) {
      return undefined;
    }

    const object = jsonObjectSchema.safeParse(error);
    const code = object.success ? (object.data.error_code ?? object.data.error) : error;

    if (typeof code === 'number' && Number.isSafeInteger(code)) {
      return String(code);
    }

    if (typeof code === 'string' && KNOWN_OAUTH_ERRORS.has(code)) {
      return code;
    }

    return 'VK_ERROR';
  }

  private decodeLifetime(rawLifetime: unknown, stage: CodeAuthStage): number | null {
    if (rawLifetime === undefined || rawLifetime === null) {
      return null;
    }

    let seconds = rawLifetime;

    if (typeof seconds === 'string' && DECIMAL_DIGITS.test(seconds)) {
      seconds = Number(seconds);
    }

    if (seconds === 0) {
      return null;
    }

    if (typeof seconds !== 'number' || !isValidTokenLifetime(seconds, this.now)) {
      throw new LoginError('INVALID_EXPIRY', stage);
    }

    return seconds;
  }
}
