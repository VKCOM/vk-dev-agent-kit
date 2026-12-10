import type { StoredCredential, StoredToken, TokenStatus } from '@contracts';
import { AuthRequiredError, CredentialStoreError, TestCredentialError } from '../errors.js';
import type { CredentialStore, CredentialStoreAccess } from './CredentialStore.js';
import {
  CREDENTIAL_SCHEMA_VERSION,
  MAX_CREDENTIAL_PROFILE_LENGTH,
  MAX_TIMESTAMP_MS,
  MILLISECONDS_PER_SECOND,
  TOKEN_EXPIRY_SKEW_MS,
} from './constants.js';
import { isSameCredential, isValidAccessToken } from './credentialValidation.js';

export { AuthRequiredError } from '../errors.js';

export interface AccessTokenManagerOptions {
  profile: string;
  now?: () => number;
}

export class AccessTokenManager {
  private readonly profile: string;
  private readonly now: () => number;
  private pendingOperations: Promise<unknown> = Promise.resolve();
  private rollbackFailure?: CredentialStoreError;

  constructor(
    private readonly store: CredentialStore,
    options: AccessTokenManagerOptions,
  ) {
    if (!options.profile.trim() || options.profile.length > MAX_CREDENTIAL_PROFILE_LENGTH) {
      throw new Error('Invalid credential profile.');
    }

    this.profile = options.profile;
    this.now = options.now ?? Date.now;
  }

  getValidAccessToken(): Promise<string> {
    return this.runSerially(async () => {
      const credential = await this.store.read();
      if (!this.belongsToCurrentProfile(credential) || this.isExpired(credential)) {
        throw new AuthRequiredError();
      }

      if (credential.testMode) {
        throw new TestCredentialError();
      }

      return credential.accessToken;
    });
  }

  getTokenStatus(): Promise<TokenStatus> {
    return this.runSerially(async () => {
      const credential = await this.store.read();
      if (!this.belongsToCurrentProfile(credential)) {
        return { authorized: false, expiresAt: null, obtainedAt: null, testMode: false };
      }

      return {
        authorized: !this.isExpired(credential),
        expiresAt: credential.expiresAt,
        obtainedAt: credential.obtainedAt,
        testMode: credential.testMode === true,
      };
    });
  }

  persist(
    accessToken: string,
    expiresIn: number | null,
    signal?: AbortSignal,
    testMode = false,
  ): Promise<void> {
    return this.runSerially(() =>
      this.store.withLock(async (store) => {
        signal?.throwIfAborted();

        const credential = this.createCredential(accessToken, expiresIn, testMode);
        const previousCredential = await store.read();
        signal?.throwIfAborted();

        try {
          await store.write(credential, signal);
          signal?.throwIfAborted();
        } catch (error) {
          await this.rollbackCancelledWrite(store, credential, previousCredential, signal);
          throw error;
        }
      }, signal),
    );
  }

  invalidateToken(accessToken: string): Promise<void> {
    return this.runSerially(() =>
      this.store.withLock(async (store) => {
        const credential = await store.read();
        if (this.belongsToCurrentProfile(credential) && credential.accessToken === accessToken) {
          await store.delete();
        }
      }),
    );
  }

  logout(): Promise<void> {
    return this.runSerially(() =>
      this.store.withLock(async (store) => {
        await store.delete();
        this.rollbackFailure = undefined;
      }),
    );
  }

  async waitForPendingOperations(): Promise<void> {
    await this.pendingOperations;
    if (this.rollbackFailure) {
      throw this.rollbackFailure;
    }
  }

  private runSerially<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.pendingOperations.then(operation);
    this.pendingOperations = result.catch(() => undefined);
    return result;
  }

  private belongsToCurrentProfile(credential: StoredCredential | null): credential is StoredToken {
    return (
      credential?.schemaVersion === CREDENTIAL_SCHEMA_VERSION && credential.profile === this.profile
    );
  }

  private isExpired(credential: StoredToken): boolean {
    return (
      credential.expiresAt !== null && credential.expiresAt - TOKEN_EXPIRY_SKEW_MS < this.now()
    );
  }

  private createCredential(
    accessToken: string,
    expiresIn: number | null,
    testMode: boolean,
  ): StoredToken {
    const obtainedAt = this.now();
    if (!isValidAccessToken(accessToken) || !this.isValidLifetime(expiresIn, obtainedAt)) {
      throw new Error('Invalid authorization response.');
    }

    return {
      schemaVersion: CREDENTIAL_SCHEMA_VERSION,
      profile: this.profile,
      accessToken,
      expiresAt: expiresIn === null ? null : obtainedAt + expiresIn * MILLISECONDS_PER_SECOND,
      obtainedAt,
      ...(testMode ? { testMode: true } : {}),
    };
  }

  private isValidLifetime(expiresIn: number | null, obtainedAt: number): boolean {
    if (expiresIn === null) {
      return true;
    }

    return (
      Number.isFinite(expiresIn) &&
      expiresIn > 0 &&
      obtainedAt + expiresIn * MILLISECONDS_PER_SECOND <= MAX_TIMESTAMP_MS
    );
  }

  private async rollbackCancelledWrite(
    store: CredentialStoreAccess,
    attemptedCredential: StoredToken,
    previousCredential: StoredCredential | null,
    signal?: AbortSignal,
  ): Promise<void> {
    if (!signal?.aborted || isSameCredential(previousCredential, attemptedCredential)) {
      return;
    }

    try {
      const currentCredential = await store.read();
      if (isSameCredential(currentCredential, attemptedCredential)) {
        await store.delete();
      }
    } catch {
      this.rollbackFailure = new CredentialStoreError();
      throw this.rollbackFailure;
    }
  }
}
