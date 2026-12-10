import { AsyncEntry } from '@napi-rs/keyring';
import type { StoredCredential, StoredToken } from '@contracts';
import { CredentialStoreError } from '../errors.js';
import { CREDENTIAL_SCHEMA_VERSION } from './constants.js';
import { isSameCredential, isStoredCredential } from './credentialValidation.js';
import { CredentialLock } from './CredentialLock.js';

export { CredentialStoreError } from '../errors.js';

export interface CredentialStoreAccess {
  read(): Promise<StoredCredential | null>;
  write(token: StoredToken, signal?: AbortSignal): Promise<void>;
  delete(): Promise<void>;
}

export interface CredentialStore extends CredentialStoreAccess {
  withLock<T>(
    operation: (store: CredentialStoreAccess) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T>;
}

export interface KeychainCredentialStoreOptions {
  service: string;
  account?: string;
  lockDirectory?: string;
}

export class KeychainCredentialStore implements CredentialStore {
  private readonly service: string;
  private readonly account: string;
  private readonly lock: CredentialLock;
  private readonly access: CredentialStoreAccess = {
    read: () => this.readUnlocked(),
    write: (token, signal) => this.writeUnlocked(token, signal),
    delete: () => this.deleteUnlocked(),
  };

  constructor(options: KeychainCredentialStoreOptions) {
    this.service = options.service;
    this.account = options.account ?? 'default';
    this.lock = new CredentialLock(this.service, this.account, {
      directory: options.lockDirectory,
    });
  }

  withLock<T>(
    operation: (store: CredentialStoreAccess) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    return this.lock.run(() => operation(this.access), signal);
  }

  read(): Promise<StoredCredential | null> {
    return this.withLock((store) => store.read());
  }

  write(token: StoredToken, signal?: AbortSignal): Promise<void> {
    return this.withLock((store) => store.write(token, signal), signal);
  }

  delete(): Promise<void> {
    return this.withLock((store) => store.delete());
  }

  private createNativeEntry(): AsyncEntry {
    return new AsyncEntry(this.service, this.account, { linux: { store: 'secret-service' } });
  }

  private async readUnlocked(): Promise<StoredCredential | null> {
    try {
      const record = await this.createNativeEntry().getSecret();
      if (record === undefined || record === null) {
        return null;
      }

      const credential: unknown = JSON.parse(Buffer.from(record).toString('utf8'));
      if (!isStoredCredential(credential)) {
        throw new CredentialStoreError();
      }

      return credential;
    } catch {
      throw new CredentialStoreError();
    }
  }

  private async writeUnlocked(token: StoredToken, signal?: AbortSignal): Promise<void> {
    if (!isStoredCredential(token) || token.schemaVersion !== CREDENTIAL_SCHEMA_VERSION) {
      throw new CredentialStoreError();
    }

    try {
      signal?.throwIfAborted();

      await this.createNativeEntry().setSecret(Buffer.from(JSON.stringify(token), 'utf8'));
      const savedCredential = await this.readUnlocked();
      if (!isSameCredential(savedCredential, token)) {
        throw new CredentialStoreError();
      }

      signal?.throwIfAborted();
    } catch {
      throw new CredentialStoreError();
    }
  }

  private async deleteUnlocked(): Promise<void> {
    try {
      await this.createNativeEntry().deleteCredential();
    } catch {
      throw new CredentialStoreError();
    }
  }
}
