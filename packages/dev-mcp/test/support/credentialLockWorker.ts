import { readFile, unlink, writeFile } from 'node:fs/promises';
import { AccessTokenManager } from '../../src/services/AuthService/credentials/AccessTokenManager.js';
import { CredentialLock } from '../../src/services/AuthService/credentials/CredentialLock.js';
import type {
  CredentialStore,
  CredentialStoreAccess,
} from '../../src/services/AuthService/credentials/CredentialStore.js';
import type { StoredCredential } from '../../src/types/index.js';

const [mode, recordPath, directory, service] = process.argv.slice(2);
if (!mode || !recordPath || !directory || !service || !process.send) {
  throw new Error('Expected worker mode, fake record, lock directory, service and IPC.');
}

const file = recordPath;
const lock = new CredentialLock(service, 'default', { directory, timeoutMs: 5000, retryMs: 10 });
let release: (() => void) | undefined;
let controller: AbortController | undefined;
let holdRead = mode === 'invalidate-held';

function report(event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    process.send!({ event }, (error) => (error ? reject(error) : resolve()));
  });
}

process.on('message', (message: unknown) => {
  if (message === 'release') release?.();
  if (message === 'abort') controller?.abort();
});

async function held(event: string): Promise<void> {
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await report(event);
  await gate;
}

const access: CredentialStoreAccess = {
  async read() {
    let credential: StoredCredential | null;
    try {
      credential = JSON.parse(await readFile(file, 'utf8')) as StoredCredential;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      credential = null;
    }
    if (holdRead) {
      holdRead = false;
      await held('read-held');
    }
    return credential;
  },
  async write(token, signal) {
    signal?.throwIfAborted();
    await writeFile(file, JSON.stringify(token), { mode: 0o600 });
    signal?.throwIfAborted();
  },
  async delete() {
    try {
      await unlink(file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  },
};

// Raw fake operations deliberately do not acquire the lock themselves: the
// regression must exercise the manager's whole read/compare/delete transaction.
const store: CredentialStore = {
  ...access,
  withLock: (operation, signal) => lock.run(() => operation(access), signal),
};
const tokens = new AccessTokenManager(store, { profile: 'code:54795792' });

async function probeWhileHeld(): Promise<void> {
  const signal = AbortSignal.timeout(250);
  try {
    await lock.run(() => report('unexpected-acquisition'), signal);
  } catch (error) {
    if (!signal.aborted) throw error;
    await report('blocked');
  }
}

async function run(): Promise<void> {
  switch (mode) {
    case 'invalidate-held':
      await tokens.invalidateToken('fixture-old-token');
      break;
    case 'persist-after-blocked': {
      const signal = AbortSignal.timeout(250);
      await report('attempting');
      try {
        await tokens.persist('fixture-new-token', null, signal);
        await report('unexpected-acquisition');
      } catch (error) {
        if (!signal.aborted) throw error;
        await report('blocked');
      }
      await tokens.persist('fixture-new-token', null);
      break;
    }
    case 'persist':
      await report('attempting');
      await tokens.persist('fixture-new-token', null);
      break;
    case 'hold':
      await lock.run(() => held('lock-held'));
      break;
    case 'aborted-wait':
      controller = new AbortController();
      await report('attempting');
      try {
        await lock.run(() => report('unexpected-acquisition'), controller.signal);
      } catch (error) {
        if (!controller.signal.aborted) throw error;
        await report('aborted');
      }
      await probeWhileHeld();
      break;
    default:
      throw new Error('Unknown credential lock worker mode.');
  }
  await report('done');
}

void run()
  .catch(async () => {
    process.exitCode = 1;
    await report('error');
  })
  .finally(() => process.disconnect?.());
