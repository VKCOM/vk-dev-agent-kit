import { createHash } from 'node:crypto';
import { mkdir, open, type FileHandle } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { CredentialStoreError } from '../errors.js';

export interface CredentialLockOptions {
  directory?: string;
  timeoutMs?: number;
  retryMs?: number;
}

interface HeldLock {
  handle: FileHandle;
  unlock: (fd: number) => void;
}

export class CredentialLock {
  private readonly directory: string;
  private readonly path: string;
  private readonly timeoutMs: number;
  private readonly retryMs: number;

  constructor(service: string, account: string, options: CredentialLockOptions = {}) {
    this.directory =
      options.directory ?? join(homedir(), '.cache', 'vk-dev-mcp', 'credential-locks');
    const key = createHash('sha256')
      .update(JSON.stringify([service, account]))
      .digest('hex');
    this.path = join(this.directory, `${key}.lock`);
    this.timeoutMs = options.timeoutMs ?? 10_000;
    this.retryMs = options.retryMs ?? 25;

    if (
      !Number.isFinite(this.timeoutMs) ||
      this.timeoutMs < 0 ||
      !Number.isFinite(this.retryMs) ||
      this.retryMs <= 0
    ) {
      throw new Error('Invalid credential lock timing.');
    }
  }

  async run<T>(operation: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    const lock = await this.acquire(signal);

    try {
      return await operation();
    } finally {
      await this.release(lock.handle, lock.unlock);
    }
  }

  private async acquire(signal?: AbortSignal): Promise<HeldLock> {
    let handle: FileHandle | undefined;
    let release: HeldLock['unlock'] | undefined;

    try {
      signal?.throwIfAborted();
      const { flockSync } = await import('fs-ext-extra-prebuilt');
      await mkdir(this.directory, { recursive: true, mode: 0o700 });
      // Keep one stable inode: unlinking the file could let two processes lock different files.
      handle = await open(this.path, 'a+', 0o600);
      const deadline = performance.now() + this.timeoutMs;

      while (true) {
        signal?.throwIfAborted();
        try {
          // Nonblocking flock uses LockFileEx on Windows. Never hold up the event loop.
          flockSync(handle.fd, 'exnb');
          release = (fd) => {
            flockSync(fd, 'un');
          };
        } catch (error) {
          const code = (error as NodeJS.ErrnoException).code;
          if (code !== 'EAGAIN' && code !== 'EWOULDBLOCK') throw error;
        }
        if (release) {
          signal?.throwIfAborted();
          return { handle, unlock: release };
        }

        const remaining = deadline - performance.now();
        if (remaining <= 0) throw new Error('Credential lock wait timed out.');
        await delay(Math.min(this.retryMs, remaining), undefined, { signal });
      }
    } catch {
      if (handle) await this.release(handle, release);
      throw new CredentialStoreError();
    }
  }

  private async release(handle: FileHandle, unlock?: HeldLock['unlock']): Promise<void> {
    try {
      try {
        unlock?.(handle.fd);
      } finally {
        await handle.close();
      }
    } catch {
      throw new CredentialStoreError();
    }
  }
}
