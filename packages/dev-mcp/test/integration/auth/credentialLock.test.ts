import { spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const loader = createRequire(import.meta.url).resolve('tsx');
const workerPath = fileURLToPath(new URL('../../support/credentialLockWorker.ts', import.meta.url));
const tsconfig = fileURLToPath(new URL('../../../tsconfig.json', import.meta.url));

interface Worker {
  child: ChildProcess;
  exited: Promise<void>;
  wait(event: string): Promise<void>;
  send(message: string): void;
}

let directory: string;
let recordPath: string;
let service: string;
const workers: Worker[] = [];

async function bounded<T>(operation: Promise<T>, milliseconds = 5000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Credential worker timed out.')), milliseconds);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function start(mode: string, cwd = directory): Worker {
  const child = spawn(
    process.execPath,
    ['--import', loader, workerPath, mode, recordPath, join(directory, 'locks'), service],
    {
      cwd,
      env: { ...process.env, TSX_TSCONFIG_PATH: tsconfig },
      stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
    },
  );
  const events = new Set<string>();
  const pending = new Map<string, { resolve(): void; reject(error: Error): void }>();
  let stderr = '';
  let failure: Error | undefined;
  child.stderr!.on('data', (chunk: Buffer) => {
    stderr += chunk.toString();
  });
  const fail = (error: Error) => {
    failure = error;
    for (const waiter of pending.values()) waiter.reject(error);
    pending.clear();
  };
  child.on('message', (message: unknown) => {
    const event = (message as { event?: unknown })?.event;
    if (typeof event !== 'string') return;
    if (event === 'error' || event === 'unexpected-acquisition') {
      fail(new Error(`Credential worker ${mode}: ${event}. ${stderr}`));
      return;
    }
    events.add(event);
    pending.get(event)?.resolve();
    pending.delete(event);
  });
  const exited = new Promise<void>((resolve) => {
    child.once('error', (error) => {
      fail(error);
      resolve();
    });
    child.once('close', (code, signal) => {
      if (pending.size) {
        fail(
          new Error(
            `Credential worker ${mode} exited (${code ?? signal}) before replying. ` +
              `Received: ${[...events].join(', ')}. ${stderr}`,
          ),
        );
      }
      resolve();
    });
  });
  const worker: Worker = {
    child,
    exited,
    wait: (event) => {
      if (failure) return Promise.reject(failure);
      if (events.has(event)) return Promise.resolve();
      return bounded(
        new Promise<void>((resolve, reject) => pending.set(event, { resolve, reject })),
      );
    },
    send: (message) => child.send(message),
  };
  workers.push(worker);
  return worker;
}

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'vk-credential-process-test-'));
  recordPath = join(directory, 'fake-credential.json');
  service = `fixture-service-${randomUUID()}`;
  await mkdir(join(directory, 'other-cwd'));
  await writeFile(
    recordPath,
    JSON.stringify({
      schemaVersion: 1,
      profile: 'code:54795792',
      accessToken: 'fixture-old-token',
      expiresAt: null,
      obtainedAt: 1,
    }),
    { mode: 0o600 },
  );
});

afterEach(async () => {
  for (const { child } of workers) {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  }
  await bounded(Promise.all(workers.splice(0).map((worker) => worker.exited)));
  await rm(directory, { recursive: true, force: true });
});

describe('credential transactions across processes without native Keychain access', () => {
  it('preserves a replacement token while another process invalidates the previous one', async () => {
    const rejecting = start('invalidate-held');
    await rejecting.wait('read-held');
    const signingIn = start('persist-after-blocked', join(directory, 'other-cwd'));
    await signingIn.wait('blocked');

    rejecting.send('release');
    await Promise.all([rejecting.wait('done'), signingIn.wait('done')]);

    expect(JSON.parse(await readFile(recordPath, 'utf8')).accessToken).toBe('fixture-new-token');
  });

  it('releases the lock when its owning process is killed', async () => {
    const owner = start('hold');
    await owner.wait('lock-held');
    const signingIn = start('persist', join(directory, 'other-cwd'));
    await signingIn.wait('attempting');

    owner.child.kill('SIGKILL');
    await bounded(owner.exited);
    await signingIn.wait('done');

    expect(JSON.parse(await readFile(recordPath, 'utf8')).accessToken).toBe('fixture-new-token');
  });

  it("cancels a waiter without releasing another process's lock", async () => {
    const owner = start('hold');
    await owner.wait('lock-held');
    const waiter = start('aborted-wait', join(directory, 'other-cwd'));
    await waiter.wait('attempting');
    waiter.send('abort');
    await waiter.wait('aborted');
    await waiter.wait('blocked');
    await waiter.wait('done');

    owner.send('release');
    await owner.wait('done');
    const signingIn = start('persist');
    await signingIn.wait('done');

    expect(JSON.parse(await readFile(recordPath, 'utf8')).accessToken).toBe('fixture-new-token');
  });
});
