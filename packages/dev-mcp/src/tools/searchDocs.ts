import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { SEARCH_DOCS_TEXT } from '@prompts';
import type { DocumentationToolDependencies } from '@contracts';
import { jsonResult, executeDocumentationTool, requestSignal } from '@tools/utils';

const MAX_SEARCH_RESULTS = 20;
const DEFAULT_SEARCH_RESULTS = 10;

export function registerSearchDocsTool(
  server: McpServer,
  dependencies: DocumentationToolDependencies,
): void {
  server.registerTool(
    'vk_docs_search',
    {
      title: SEARCH_DOCS_TEXT.title,
      description: SEARCH_DOCS_TEXT.description,
      inputSchema: z.object({
        query: z.string().trim().min(1).describe(SEARCH_DOCS_TEXT.query),
        lang: z.enum(['ru', 'en']).default('en').describe(SEARCH_DOCS_TEXT.language),
        count: z.number().int().min(1).max(MAX_SEARCH_RESULTS).default(DEFAULT_SEARCH_RESULTS),
        offset: z.number().int().min(0).default(0).describe(SEARCH_DOCS_TEXT.offset),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async (params, context) => {
      return executeDocumentationTool(dependencies, 'vk_docs_search', async () => {
        const signal = requestSignal(context.mcpReq.signal, dependencies.signal);
        const result = await dependencies.documentation.search(params, signal);

        return jsonResult({ total_count: result.totalCount, items: result.items });
      });
    },
  );
}
