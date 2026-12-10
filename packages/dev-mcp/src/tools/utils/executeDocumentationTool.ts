import type { DocumentationToolDependencies } from '@contracts';
import { describeError } from '@utils';
import { errorResult } from './results.js';

export async function executeDocumentationTool<T>(
  dependencies: DocumentationToolDependencies,
  toolName: string,
  execute: () => Promise<T>,
): Promise<T | ReturnType<typeof errorResult>> {
  try {
    return await execute();
  } catch (error) {
    const failure = describeError(error);
    dependencies.logger.error('Documentation tool failed.', {
      tool: toolName,
      code: failure.code,
    });

    return errorResult(failure.message);
  }
}

export function requestSignal(request: AbortSignal, serverLifetime?: AbortSignal): AbortSignal {
  if (serverLifetime) {
    return AbortSignal.any([request, serverLifetime]);
  }

  return request;
}
