import { describe, expect, it, vi } from 'vitest';
import { AccessTokenManager } from '../../../src/services/AuthService/credentials/AccessTokenManager.js';
import type { CredentialStoreAccess } from '../../../src/services/AuthService/credentials/CredentialStore.js';
import { MemoryCredentialStore } from '../../support/authHarness.js';

function gate() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });

  return { promise, release };
}

function setup() {
  const store = new MemoryCredentialStore();
  const first = new AccessTokenManager(store, { profile: 'code:54795792' });
  const second = new AccessTokenManager(store, { profile: 'code:54795792' });
  const secondQueued = gate();
  const withLock = store.withLock.bind(store);
  let requests = 0;

  vi.spyOn(store, 'withLock').mockImplementation(
    <T>(operation: (access: CredentialStoreAccess) => Promise<T>, signal?: AbortSignal) => {
      if (++requests === 2) secondQueued.release();

      return withLock(operation, signal);
    },
  );

  return { store, first, second, secondQueued };
}

describe('credential transactions shared by separate token managers', () => {
  it('preserves a login queued while a rejected token is being deleted', async () => {
    const { store, first, second, secondQueued } = setup();
    store.record = {
      schemaVersion: 1,
      profile: 'code:54795792',
      accessToken: 'fixture-rejected-token',
      expiresAt: null,
      obtainedAt: 1,
    };
    const deleting = gate();
    const finishDelete = gate();
    store.delete.mockImplementationOnce(async () => {
      deleting.release();
      await finishDelete.promise;
      store.record = null;
    });

    const invalidating = first.invalidateToken('fixture-rejected-token');
    await deleting.promise;
    const signingIn = second.persist('fixture-replacement-token', null);
    await secondQueued.promise;

    try {
      expect(store.write).not.toHaveBeenCalled();
    } finally {
      finishDelete.release();
      await Promise.all([invalidating, signingIn]);
    }

    expect(await second.getValidAccessToken()).toBe('fixture-replacement-token');
    expect(store.delete).toHaveBeenCalledOnce();
  });

  it('finishes cancelled-write cleanup before another manager can save its login', async () => {
    const { store, first, second, secondQueued } = setup();
    const controller = new AbortController();
    const deleting = gate();
    const finishDelete = gate();
    store.write.mockImplementationOnce(async (token) => {
      store.record = { ...token };
      controller.abort();
    });
    store.delete.mockImplementationOnce(async () => {
      deleting.release();
      await finishDelete.promise;
      store.record = null;
    });

    const cancelling = expect(
      first.persist('fixture-cancelled-token', null, controller.signal),
    ).rejects.toThrow();
    await deleting.promise;
    const signingIn = second.persist('fixture-replacement-token', null);
    await secondQueued.promise;

    try {
      expect(store.write).toHaveBeenCalledOnce();
    } finally {
      finishDelete.release();
      await Promise.all([cancelling, signingIn]);
    }

    expect(await second.getValidAccessToken()).toBe('fixture-replacement-token');
    expect(store.delete).toHaveBeenCalledOnce();
  });
});
