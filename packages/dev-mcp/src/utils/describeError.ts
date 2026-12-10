import { AuthRequiredError, TestCredentialError } from '@services/AuthService';
import { VkApiError, VkHttpError } from '../services/ApiService/errors.js';
import { HiddenPageError } from '@services/DocumentationService';

const INVALID_ACCESS_TOKEN_ERROR_CODE = 5;

const HTTP_ERROR_MESSAGES = {
  TIMEOUT: 'The VK request timed out.',
  ABORTED: 'The request was cancelled.',
  NETWORK_ERROR: 'Could not reach VK.',
  HTTP_ERROR: 'VK returned an HTTP error.',
  INVALID_RESPONSE: 'VK returned an invalid response.',
};

export function describeError(error: unknown): { code: string | number; message: string } {
  const requiresLogin =
    error instanceof AuthRequiredError ||
    (error instanceof VkApiError && error.code === INVALID_ACCESS_TOKEN_ERROR_CODE);

  if (requiresLogin) {
    return { code: 'AUTH_REQUIRED', message: new AuthRequiredError().message };
  }

  if (error instanceof TestCredentialError) {
    return { code: 'TEST_CREDENTIAL', message: error.message };
  }

  if (error instanceof HiddenPageError) {
    return { code: 'HIDDEN_PAGE', message: 'The page is unavailable.' };
  }

  if (error instanceof VkApiError) {
    return { code: error.code, message: `VK API error: ${error.code}.` };
  }

  if (error instanceof VkHttpError) {
    return { code: error.code, message: HTTP_ERROR_MESSAGES[error.code] };
  }

  if (error instanceof Error && error.name === 'CredentialStoreError') {
    return {
      code: 'KEYCHAIN_ERROR',
      message: 'Could not read the system Keychain. Check access to the credential store.',
    };
  }

  return {
    code: 'UNKNOWN',
    message: 'Could not complete the request. Check the configuration and try again.',
  };
}
