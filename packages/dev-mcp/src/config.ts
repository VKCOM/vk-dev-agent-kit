import { z } from 'zod';
import { DEFAULT_AUTH_CLIENT_ID } from '@services/ApiService';
import type { LogLevel } from '@services/LogService';

export interface AuthConfig {
  keychainService: string;
  clientId: number;
}

export interface ServerConfig {
  auth: AuthConfig;
  api: {
    host: string;
    version: string;
    timeoutMs: number;
    headers: Record<string, string>;
  };
  logLevel: LogLevel;
  shutdownTimeoutMs: number;
}

export class ConfigurationError extends Error {
  constructor(settingName: string) {
    super(`Invalid configuration setting ${settingName}. See README.`);
    this.name = 'ConfigurationError';
  }
}

const DEFAULT_API_HOST = 'https://api.vk.ru/method/';
const DEFAULT_API_VERSION = '5.131';
const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;
const MAX_REQUEST_TIMEOUT_MS = 120_000;
const DEFAULT_SHUTDOWN_TIMEOUT_MS = 5000;
const MAX_SHUTDOWN_TIMEOUT_MS = 30_000;
const DECIMAL_INTEGER_PATTERN = /^\d+$/;

function readEnvironmentValue(env: NodeJS.ProcessEnv, settingName: string): string | undefined {
  return env[settingName]?.trim() || undefined;
}

function readValidatedSetting<T>(
  env: NodeJS.ProcessEnv,
  settingName: string,
  schema: z.ZodType<T>,
  fallback: T,
): T {
  const value = readEnvironmentValue(env, settingName);

  if (value === undefined) {
    return fallback;
  }

  const result = schema.safeParse(value);

  if (!result.success) {
    throw new ConfigurationError(settingName);
  }

  return result.data;
}

function readPositiveInteger(
  env: NodeJS.ProcessEnv,
  settingName: string,
  fallback: number,
  maximum: number,
): number {
  const schema = z
    .string()
    .regex(DECIMAL_INTEGER_PATTERN)
    .transform(Number)
    .pipe(z.number().int().positive().max(maximum));

  return readValidatedSetting(env, settingName, schema, fallback);
}

function readAuthConfig(env: NodeJS.ProcessEnv): AuthConfig {
  return {
    keychainService:
      readEnvironmentValue(env, 'VK_DOCS_MCP_KEYCHAIN_SERVICE') ?? 'dev-mcp-code-auth',
    clientId: DEFAULT_AUTH_CLIENT_ID,
  };
}

function readApiConfig(env: NodeJS.ProcessEnv): ServerConfig['api'] {
  return {
    host: DEFAULT_API_HOST,
    version: readEnvironmentValue(env, 'VK_DOCS_MCP_API_VERSION') ?? DEFAULT_API_VERSION,
    timeoutMs: readPositiveInteger(
      env,
      'VK_DOCS_MCP_REQUEST_TIMEOUT_MS',
      DEFAULT_REQUEST_TIMEOUT_MS,
      MAX_REQUEST_TIMEOUT_MS,
    ),
    headers: {
      origin: 'https://dev.vk.ru',
      referer: 'https://dev.vk.ru/',
      'user-agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 YaBrowser/26.4.0.0 Safari/537.36',
    },
  };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  return {
    auth: readAuthConfig(env),
    api: readApiConfig(env),
    logLevel: readValidatedSetting(
      env,
      'VK_DOCS_MCP_LOG_LEVEL',
      z.enum(['debug', 'info', 'warn', 'error']),
      'info',
    ),
    shutdownTimeoutMs: readPositiveInteger(
      env,
      'VK_DOCS_MCP_SHUTDOWN_TIMEOUT_MS',
      DEFAULT_SHUTDOWN_TIMEOUT_MS,
      MAX_SHUTDOWN_TIMEOUT_MS,
    ),
  };
}
