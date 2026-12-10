import type { LoginStage } from '@contracts';
import { LoginError } from '../../AuthService/errors.js';
import { MAX_DATE_TIMESTAMP_MS, MILLISECONDS_PER_SECOND } from '../constants.js';
import { VkHttpError } from '../errors.js';

export function isValidTokenLifetime(seconds: number, now: () => number): boolean {
  return (
    Number.isFinite(seconds) &&
    seconds > 0 &&
    now() + seconds * MILLISECONDS_PER_SECOND <= MAX_DATE_TIMESTAMP_MS
  );
}

export function describeAuthRequestFailure(error: unknown, stage: LoginStage): LoginError {
  if (error instanceof VkHttpError && error.code === 'HTTP_ERROR') {
    return new LoginError(`HTTP_${error.status}`, stage);
  }

  if (error instanceof VkHttpError && error.code === 'INVALID_RESPONSE') {
    return new LoginError('INVALID_RESPONSE', stage);
  }

  return new LoginError('NETWORK_ERROR', stage);
}
