export const DEFAULT_AUTH_CLIENT_ID = 54795792;
export const CODE_AUTH_OAUTH_URL = 'https://oauth.vk.ru/';
export const CODE_AUTH_REQUEST_TIMEOUT_MS = 10_000;
export const AUTH_POLL_INTERVAL_MS = 2_000;
export const SLOW_AUTH_POLL_INTERVAL_MS = 5_000;
export const MAX_TIMER_DELAY_MS = 2_147_483_647;
export const MILLISECONDS_PER_SECOND = 1000;
export const MAX_DATE_TIMESTAMP_MS = 8_640_000_000_000_000;
export const MAX_ACCESS_TOKEN_LENGTH = 16_384;
export const MAX_AUTH_IDENTIFIER_LENGTH = 4096;

export const DECIMAL_DIGITS = /^\d+$/;
export const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

export const KNOWN_OAUTH_ERRORS = new Set([
  'authorization_pending',
  'slow_down',
  'access_denied',
  'expired_token',
  'invalid_request',
  'invalid_client',
  'invalid_grant',
  'invalid_scope',
  'unauthorized_client',
]);
