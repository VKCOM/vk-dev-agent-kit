import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { AUTH_LOGIN_TEXT, AUTH_STATUS_TEXT } from '@prompts';
import type { LoginStatus, AuthToolDependencies } from '@contracts';
import { describeError } from '@utils';
import { errorResult, jsonResult, requestSignal } from '@tools/utils';

const MAX_STATUS_WAIT_SECONDS = 25;
const FAILED_LOGIN_STATUSES = new Set<LoginStatus['status']>(['failed', 'expired', 'cancelled']);

function loginResult(value: LoginStatus) {
  const result = jsonResult({ ...value });

  if (FAILED_LOGIN_STATUSES.has(value.status)) {
    return { ...result, isError: true as const };
  }

  return result;
}

export function registerAuthTools(server: McpServer, dependencies: AuthToolDependencies): void {
  server.registerTool(
    'vk_auth_login',
    {
      title: AUTH_LOGIN_TEXT.title,
      description: AUTH_LOGIN_TEXT.description,
      inputSchema: z.object({}),
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async () => {
      try {
        return loginResult(await dependencies.auth.start());
      } catch (error) {
        return errorResult(describeError(error).message);
      }
    },
  );

  server.registerTool(
    'vk_auth_status',
    {
      title: AUTH_STATUS_TEXT.title,
      description: AUTH_STATUS_TEXT.description,
      inputSchema: z.object({
        wait_seconds: z.number().int().min(0).max(MAX_STATUS_WAIT_SECONDS).default(0),
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    async ({ wait_seconds }, context) => {
      try {
        const signal = requestSignal(context.mcpReq.signal, dependencies.signal);
        const status = await dependencies.auth.status(wait_seconds, signal);

        return loginResult(status);
      } catch (error) {
        return errorResult(describeError(error).message);
      }
    },
  );
}
