import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { GET_PAGE_TEXT } from '@prompts';
import type { DocumentationToolDependencies } from '@contracts';
import {
  errorResult,
  executeDocumentationTool,
  normalizePageInput,
  requestSignal,
} from '@tools/utils';

export function registerGetPageTool(
  server: McpServer,
  dependencies: DocumentationToolDependencies,
): void {
  server.registerTool(
    'vk_docs_get_page',
    {
      title: GET_PAGE_TEXT.title,
      description: GET_PAGE_TEXT.description,
      inputSchema: z.object({
        page_id: z.string().trim().min(1).describe(GET_PAGE_TEXT.pageId),
        lang: z.enum(['ru', 'en']).default('en').describe(GET_PAGE_TEXT.language),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ page_id, lang }, context) => {
      const page = normalizePageInput(page_id);
      if (!page) {
        return errorResult(GET_PAGE_TEXT.invalidPage);
      }

      return executeDocumentationTool(dependencies, 'vk_docs_get_page', async () => {
        const signal = requestSignal(context.mcpReq.signal, dependencies.signal);
        const markdown = await dependencies.documentation.getPage(page.path, lang, signal);

        return { content: [{ type: 'text' as const, text: markdown }] };
      });
    },
  );
}
