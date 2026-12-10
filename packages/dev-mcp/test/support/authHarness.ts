import { vi } from 'vitest';
import { ApiService } from '@services/ApiService';
import type { CredentialStore, CredentialStoreAccess } from '@services/AuthService';
import type { StoredCredential, StoredToken } from '@contracts';

export class MemoryCredentialStore implements CredentialStore {
  record: StoredCredential | null = null;
  private pendingOperations: Promise<unknown> = Promise.resolve();

  withLock<T>(
    operation: (store: CredentialStoreAccess) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    const result = this.pendingOperations.then(() => {
      signal?.throwIfAborted();
      return operation(this);
    });
    this.pendingOperations = result.catch(() => undefined);
    return result;
  }

  read = vi.fn(async (): Promise<StoredCredential | null> => {
    return this.record && { ...this.record };
  });

  write = vi.fn(async (token: StoredToken, signal?: AbortSignal): Promise<void> => {
    signal?.throwIfAborted();
    this.record = { ...token };
  });

  delete = vi.fn(async (): Promise<void> => {
    this.record = null;
  });
}

export function createAuthApi(fetch: typeof globalThis.fetch): ApiService {
  return new ApiService({
    apiHost: 'https://api.vk.ru/method/',
    apiVersion: '5.131',
    timeoutMs: 10_000,
    fetch,
  });
}
