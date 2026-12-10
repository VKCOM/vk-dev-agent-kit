import type { StoredCredential, StoredToken } from '@contracts';
import {
  CREDENTIAL_SCHEMA_VERSION,
  MAX_ACCESS_TOKEN_LENGTH,
  MAX_CREDENTIAL_PROFILE_LENGTH,
} from './constants.js';

function isPositiveFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function hasSupportedMetadata(record: Record<string, unknown>): boolean {
  const isUnprofiledRecord = record.schemaVersion === undefined && record.profile === undefined;
  if (isUnprofiledRecord) {
    return true;
  }

  return (
    record.schemaVersion === CREDENTIAL_SCHEMA_VERSION &&
    typeof record.profile === 'string' &&
    record.profile.length > 0 &&
    record.profile.length <= MAX_CREDENTIAL_PROFILE_LENGTH
  );
}

export function isValidAccessToken(value: unknown): value is string {
  return (
    typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_ACCESS_TOKEN_LENGTH
  );
}

export function isStoredCredential(value: unknown): value is StoredCredential {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }

  const record = value as Record<string, unknown>;
  const hasValidExpiry = record.expiresAt === null || isPositiveFiniteNumber(record.expiresAt);
  const hasValidTestMode = record.testMode === undefined || typeof record.testMode === 'boolean';

  return (
    hasSupportedMetadata(record) &&
    isValidAccessToken(record.accessToken) &&
    hasValidExpiry &&
    isPositiveFiniteNumber(record.obtainedAt) &&
    hasValidTestMode
  );
}

export function isSameCredential(actual: StoredCredential | null, expected: StoredToken): boolean {
  if (!actual) {
    return false;
  }

  return (
    actual.schemaVersion === expected.schemaVersion &&
    actual.profile === expected.profile &&
    actual.accessToken === expected.accessToken &&
    actual.obtainedAt === expected.obtainedAt &&
    actual.expiresAt === expected.expiresAt &&
    Boolean(actual.testMode) === Boolean(expected.testMode)
  );
}
