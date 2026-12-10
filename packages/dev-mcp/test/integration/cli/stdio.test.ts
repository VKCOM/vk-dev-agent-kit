import { execFile, spawn } from 'node:child_process';
import { accessSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { JSONRPCMessageSchema } from '@modelcontextprotocol/sdk/types.js';

const cliPath = fileURLToPath(new URL('../../../dist/cli.js', import.meta.url));
const packageRoot = fileURLToPath(new URL('../../..', import.meta.url));
const sourceCliPath = fileURLToPath(new URL('../../../src/cli.ts', import.meta.url));
const tsxCliPath = createRequire(import.meta.url).resolve('tsx/cli');
const runFile = promisify(execFile);
const shutdownCases =
  process.platform === 'win32' ? (['EOF'] as const) : (['EOF', 'SIGTERM'] as const);

beforeAll(() => {
  accessSync(cliPath);
});

function environment(): Record<string, string> {
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
  return {
    ...inherited,
    VK_DOCS_MCP_KEYCHAIN_SERVICE: 'dev-mcp-test-do-not-access',
    VK_DOCS_MCP_LOG_LEVEL: 'info',
    VK_DOCS_MCP_SHUTDOWN_TIMEOUT_MS: '1500',
  };
}

async function bounded<T>(operation: Promise<T>, milliseconds = 5000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('MCP child process did not finish in time.')),
          milliseconds,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

describe('built CLI over stdio without native credential or OAuth operations', () => {
  it('resolves public aliases in the source CLI through tsx', async () => {
    const { stdout, stderr } = await runFile(
      process.execPath,
      [tsxCliPath, sourceCliPath, '--help'],
      {
        cwd: packageRoot,
        env: environment(),
        timeout: 5000,
      },
    );

    expect(stdout).toContain('Usage: dev-mcp');
    expect(stdout).toContain('serve');
    expect(stdout).toContain('auth');
    expect(stderr).not.toMatch(/Cannot find|ERR_MODULE_NOT_FOUND|ERR_INVALID_MODULE_SPECIFIER/);
  });

  it('initializes and lists tools via the SDK', async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [cliPath, 'serve'],
      cwd: packageRoot,
      env: environment(),
      stderr: 'pipe',
    });
    const client = new Client({ name: 'stdio-test-client', version: '1.0.0' });
    const errors: Error[] = [];
    let stderr = '';
    client.onerror = (error) => {
      errors.push(error);
    };
    transport.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    try {
      await bounded(client.connect(transport));
      expect(client.getServerVersion()?.name).toBe('@vkontakte/dev-mcp');
      expect(client.getInstructions()).toContain('vk_auth_login');
      expect(client.getInstructions()).toContain('vk_docs_search');
      expect(client.getInstructions()).toContain('vk_docs_get_page');
      const { tools } = await client.listTools();
      expect(tools.map((tool) => tool.name).sort()).toEqual([
        'vk_auth_login',
        'vk_auth_status',
        'vk_docs_get_page',
        'vk_docs_search',
      ]);
      expect(errors).toEqual([]);
      expect(stderr).not.toMatch(/keychain.*unavailable/i);
    } finally {
      await bounded(client.close());
    }
  });

  it.each(shutdownCases)('keeps stdout JSON-RPC only and shuts down on %s', async (shutdown) => {
    const child = spawn(process.execPath, [cliPath, 'serve'], {
      cwd: packageRoot,
      env: environment(),
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const lines: unknown[] = [];
    const invalidLines: string[] = [];
    let stderr = '';
    const pending = new Map<
      number,
      { resolve(value: Record<string, unknown>): void; reject(error: Error): void }
    >();
    const reader = createInterface({ input: child.stdout, crlfDelay: Infinity });
    const exited = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>(
      (resolve, reject) => {
        child.once('error', reject);
        child.once('close', (code, signal) => {
          for (const waiter of pending.values())
            waiter.reject(new Error('MCP exited before replying.'));
          pending.clear();
          resolve({ code, signal });
        });
      },
    );
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    reader.on('line', (line) => {
      try {
        const parsed: unknown = JSON.parse(line);
        if (!JSONRPCMessageSchema.safeParse(parsed).success) {
          invalidLines.push(line);
          return;
        }
        lines.push(parsed);
        const message = parsed as Record<string, unknown>;
        if (typeof message.id === 'number') {
          pending.get(message.id)?.resolve(message);
          pending.delete(message.id);
        }
      } catch {
        invalidLines.push(line);
      }
    });
    const request = (id: number, method: string, params: Record<string, unknown>) =>
      bounded(
        new Promise<Record<string, unknown>>((resolve, reject) => {
          pending.set(id, { resolve, reject });
          child.stdin.write(
            JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n',
            (error) => {
              if (error) {
                pending.delete(id);
                reject(error);
              }
            },
          );
        }),
      );
    try {
      const initialized = await request(1, 'initialize', {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'raw-stdio-test-client', version: '1.0.0' },
      });
      expect(initialized.error).toBeUndefined();
      child.stdin.write(
        JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n',
      );
      const listed = await request(2, 'tools/list', {});
      expect(listed.error).toBeUndefined();
      expect((listed.result as { tools: unknown[] }).tools).toHaveLength(4);
      if (shutdown === 'EOF') child.stdin.end();
      else child.kill('SIGTERM');
      const exit = await bounded(exited);
      expect(exit).toEqual({ code: 0, signal: null });
      expect(invalidLines).toEqual([]);
      expect(lines).toHaveLength(2);
      expect(stderr).toContain('stdio');
      expect(stderr).not.toMatch(/keychain.*unavailable/i);
    } finally {
      reader.close();
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
      child.stdin.destroy();
    }
  });
});
