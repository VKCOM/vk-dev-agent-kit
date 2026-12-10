import type { LoginStage } from '@contracts';

export class AuthRequiredError extends Error {
  constructor() {
    super(
      'VK sign-in is required to access documentation. Call vk_auth_login, show the user ' +
        'authorizationUrl, then check vk_auth_status. Never ask the user to paste a token into chat.',
    );
    this.name = 'AuthRequiredError';
  }
}

export class CredentialStoreError extends Error {
  constructor() {
    super(
      'The system Keychain is unavailable or contains an invalid credential. ' +
        'Unlock the store; use auth logout to reset the credential.',
    );
    this.name = 'CredentialStoreError';
  }
}

export class TestCredentialError extends Error {
  constructor() {
    super('A test token cannot be used for VK API requests. Run auth logout and sign in again.');
    this.name = 'TestCredentialError';
  }
}

export class LoginError extends Error {
  constructor(
    readonly code: string,
    readonly stage: LoginStage,
  ) {
    super(`VK auth: ${stage}, ${code}`);
    this.name = 'LoginError';
  }
}
