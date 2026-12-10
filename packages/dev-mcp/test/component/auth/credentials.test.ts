import { createAuthApi } from '../../support/authHarness.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

const keyring = vi.hoisted(() => ({
  constructor: vi.fn(),
  getSecret: vi.fn(),
  setSecret: vi.fn(),
  deleteCredential: vi.fn(),
}));
vi.mock('@napi-rs/keyring', () => ({
  AsyncEntry: class {
    constructor(...args: unknown[]) {
      keyring.constructor(...args);
    }
    getSecret = keyring.getSecret;
    setSecret = keyring.setSecret;
    deleteCredential = keyring.deleteCredential;
  },
}));
import {
  CredentialStoreError,
  KeychainCredentialStore,
} from '../../../src/services/AuthService/credentials/CredentialStore.js';
import { AccessTokenManager } from '../../../src/services/AuthService/credentials/AccessTokenManager.js';
import { AuthService } from '@services/AuthService';
import { CodeLoginFlow } from '../../../src/services/AuthService/CodeLoginFlow.js';

const lockDirectory = mkdtempSync(join(tmpdir(), 'vk-credential-store-test-'));
const store = new KeychainCredentialStore({
  service: 'fixture-only-keychain',
  lockDirectory,
});
let activeAuth: AuthService | undefined;

afterEach(async () => {
  await activeAuth?.close();
  activeAuth = undefined;
  vi.resetAllMocks();
});

afterAll(() => {
  rmSync(lockDirectory, { recursive: true, force: true });
});

describe('mandatory OS credential store', () => {
  const token = {
    schemaVersion: 1 as const,
    profile: 'code:54795792',
    accessToken: 'fixture-only-secret',
    expiresAt: null,
    obtainedAt: 1,
    testMode: true,
  };

  it('does not touch the native store during construction', () => {
    new KeychainCredentialStore({ service: 'fixture-constructor', lockDirectory });
    expect(keyring.constructor).not.toHaveBeenCalled();
  });

  it.each(['write', 'delete'] as const)(
    'does not perform a native %s when the lock directory is inaccessible',
    async (operation) => {
      const unavailableDirectory = join(lockDirectory, `not-a-directory-${operation}`);
      writeFileSync(unavailableDirectory, 'fixture');
      const unavailableStore = new KeychainCredentialStore({
        service: 'fixture-lock-failure',
        lockDirectory: unavailableDirectory,
      });

      await expect(
        operation === 'write' ? unavailableStore.write(token) : unavailableStore.delete(),
      ).rejects.toBeInstanceOf(CredentialStoreError);
      expect(keyring.constructor).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, null])(
    'treats a missing native record (%s) as signed out',
    async (missing) => {
      keyring.getSecret.mockResolvedValueOnce(missing);
      await expect(store.read()).resolves.toBeNull();
      expect(keyring.constructor).toHaveBeenCalledWith('fixture-only-keychain', 'default', {
        linux: { store: 'secret-service' },
      });
    },
  );

  it('distinguishes an inaccessible keychain from an absent record', async () => {
    keyring.getSecret.mockRejectedValueOnce(new Error('native details must not leak'));
    await expect(store.read()).rejects.toBeInstanceOf(CredentialStoreError);
  });

  it.each(['uint8array', 'array'])('reads a UTF-8 JSON credential from %s', async (kind) => {
    const bytes = Buffer.from(JSON.stringify(token), 'utf8');
    keyring.getSecret.mockResolvedValueOnce(
      kind === 'array' ? Array.from(bytes) : Uint8Array.from(bytes),
    );
    await expect(store.read()).resolves.toEqual(token);
  });

  it('confirms persisted data by reading it before reporting success', async () => {
    keyring.setSecret.mockResolvedValueOnce(undefined);
    keyring.getSecret.mockResolvedValueOnce(Buffer.from(JSON.stringify(token), 'utf8'));
    await expect(store.write(token)).resolves.toBeUndefined();
    expect(keyring.setSecret).toHaveBeenCalledWith(Buffer.from(JSON.stringify(token), 'utf8'));
    expect(keyring.getSecret).toHaveBeenCalledOnce();
  });

  it('rejects a write that cannot subsequently be read', async () => {
    keyring.setSecret.mockResolvedValueOnce(undefined);
    keyring.getSecret.mockResolvedValueOnce(undefined);
    await expect(store.write(token)).rejects.toBeInstanceOf(CredentialStoreError);
  });

  it('fails closed on write failure without exposing the token', async () => {
    keyring.setSecret.mockRejectedValueOnce(new Error('fixture-sensitive-details'));
    await expect(
      store.write({ ...token, accessToken: 'fixture-secret', obtainedAt: Date.now() }),
    ).rejects.toThrow(CredentialStoreError);
  });

  it.each(['{', 'null', '[]', '{"accessToken":123}'])(
    'rejects malformed JSON or credential schema (%s)',
    async (record) => {
      keyring.getSecret.mockResolvedValueOnce(Buffer.from(record, 'utf8'));
      await expect(store.read()).rejects.toBeInstanceOf(CredentialStoreError);
    },
  );

  it('reports credential deletion failures', async () => {
    keyring.deleteCredential.mockRejectedValueOnce(new Error('locked'));
    await expect(store.delete()).rejects.toBeInstanceOf(CredentialStoreError);
  });

  it('preserves readable unversioned records for the profile policy to reject safely', async () => {
    const unversioned = { accessToken: 'fixture-old-record', expiresAt: null, obtainedAt: 1 };
    keyring.getSecret.mockResolvedValueOnce(Buffer.from(JSON.stringify(unversioned), 'utf8'));
    await expect(store.read()).resolves.toEqual(unversioned);
    expect(keyring.deleteCredential).not.toHaveBeenCalled();
  });

  it.each([
    { ...token, schemaVersion: 2 },
    { ...token, profile: undefined },
    { ...token, profile: '' },
  ])('fails closed for unsupported or partial profile metadata', async (invalid) => {
    keyring.getSecret.mockResolvedValueOnce(Buffer.from(JSON.stringify(invalid), 'utf8'));
    await expect(store.read()).rejects.toBeInstanceOf(CredentialStoreError);
  });

  it('rejects a read-after-write profile mismatch', async () => {
    keyring.getSecret.mockResolvedValueOnce(
      Buffer.from(JSON.stringify({ ...token, profile: 'other-profile' }), 'utf8'),
    );
    await expect(store.write(token)).rejects.toBeInstanceOf(CredentialStoreError);
  });

  it.each(['write', 'delete'] as const)(
    'protects a direct %s from overlapping another store instance transaction',
    async (operation) => {
      let record: Uint8Array | undefined;
      keyring.getSecret.mockImplementation(async () => record);
      keyring.setSecret.mockImplementation(async (bytes: Uint8Array) => {
        record = Uint8Array.from(bytes);
      });
      keyring.deleteCredential.mockImplementation(async () => {
        record = undefined;
      });
      const peer = new KeychainCredentialStore({
        service: 'fixture-only-keychain',
        lockDirectory,
      });
      const replacement = { ...token, accessToken: 'fixture-replacement-token', obtainedAt: 2 };
      let entered!: () => void;
      let release!: () => void;
      const enteredTransaction = new Promise<void>((resolve) => {
        entered = resolve;
      });
      const finishTransaction = new Promise<void>((resolve) => {
        release = resolve;
      });
      const transaction = store.withLock(async (access) => {
        entered();
        await finishTransaction;
        await access.write(token);
      });
      await enteredTransaction;
      const mutation = operation === 'write' ? peer.write(replacement) : peer.delete();

      try {
        expect(keyring.setSecret).not.toHaveBeenCalled();
        expect(keyring.deleteCredential).not.toHaveBeenCalled();
      } finally {
        release();
        await Promise.all([transaction, mutation]);
      }

      await expect(peer.read()).resolves.toEqual(operation === 'write' ? replacement : null);
    },
  );

  it('does not write an already cancelled operation', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(store.write(token, controller.signal)).rejects.toBeInstanceOf(
      CredentialStoreError,
    );
    expect(keyring.setSecret).not.toHaveBeenCalled();
  });

  it.each(['written', 'read-back-failed', 'replaced', 'write-failed'])(
    'awaits native completion and rolls back safely on close: %s',
    async (mode) => {
      const previous = { accessToken: 'fixture-previous-secret', obtainedAt: 1, expiresAt: null };
      let record: Uint8Array | undefined =
        mode === 'write-failed'
          ? Uint8Array.from(Buffer.from(JSON.stringify(previous), 'utf8'))
          : undefined;
      let releaseWrite!: () => void;
      let entered!: () => void;
      let readBackFailure = mode === 'read-back-failed';
      let writeFinished = false;
      const enteredWrite = new Promise<void>((resolve) => {
        entered = resolve;
      });
      const writeGate = new Promise<void>((resolve) => {
        releaseWrite = resolve;
      });
      keyring.getSecret.mockImplementation(async () => {
        if (writeFinished && readBackFailure) {
          readBackFailure = false;
          throw new Error('fixture-native-read-error');
        }
        return record === undefined ? undefined : Uint8Array.from(record);
      });
      keyring.setSecret.mockImplementation(async (bytes: Uint8Array) => {
        const saved = Uint8Array.from(bytes);
        entered();
        await writeGate;
        if (mode === 'write-failed') throw new Error('fixture-write-error');
        record = saved;
        writeFinished = true;
        if (mode === 'replaced') {
          const replacement = JSON.parse(Buffer.from(saved).toString('utf8'));
          replacement.obtainedAt += 1;
          record = Uint8Array.from(Buffer.from(JSON.stringify(replacement), 'utf8'));
        }
      });
      keyring.deleteCredential.mockImplementation(async () => {
        record = undefined;
      });
      const tokens = new AccessTokenManager(store, { profile: 'code:54795792' });
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(Response.json({ access_token: 'fixture-cancelled-secret' }));
      activeAuth = new AuthService(tokens, new CodeLoginFlow(tokens, createAuthApi(fetchMock)));
      const starting = activeAuth.start();
      await enteredWrite;
      let closed = false;
      const closing = activeAuth.close().then(() => {
        closed = true;
      });
      await Promise.resolve();
      const closedEarly = closed;
      releaseWrite();
      await Promise.all([starting, closing]);
      expect(closedEarly).toBe(false);
      expect(keyring.setSecret.mock.calls[0]).toHaveLength(1);
      if (mode === 'written' || mode === 'read-back-failed') {
        expect(record).toBeUndefined();
        expect(keyring.deleteCredential).toHaveBeenCalledOnce();
        const nextProcessTokens = new AccessTokenManager(store, { profile: 'code:54795792' });
        expect((await nextProcessTokens.getTokenStatus()).authorized).toBe(false);
      } else {
        expect(record).toBeDefined();
        expect(keyring.deleteCredential).not.toHaveBeenCalled();
        if (mode === 'write-failed') expect(await store.read()).toEqual(previous);
      }
    },
  );

  it('reports close cleanup failure when the native record cannot be checked', async () => {
    let releaseWrite!: () => void;
    let entered!: () => void;
    let written = false;
    const enteredWrite = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const writeGate = new Promise<void>((resolve) => {
      releaseWrite = resolve;
    });
    keyring.getSecret.mockImplementation(async () => {
      if (written) throw new Error('fixture-locked-native-store');
      return undefined;
    });
    keyring.setSecret.mockImplementation(async () => {
      entered();
      await writeGate;
      written = true;
    });
    const tokens = new AccessTokenManager(store, { profile: 'code:54795792' });
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ access_token: 'fixture-secret' }));
    const closingAuth = new AuthService(
      tokens,
      new CodeLoginFlow(tokens, createAuthApi(fetchMock)),
    );
    const starting = closingAuth.start();
    await enteredWrite;
    const closing = closingAuth.close();
    const observed = expect(closing).rejects.toBeInstanceOf(CredentialStoreError);
    releaseWrite();
    await Promise.all([starting, observed]);
    expect(keyring.deleteCredential).not.toHaveBeenCalled();
  });
});
