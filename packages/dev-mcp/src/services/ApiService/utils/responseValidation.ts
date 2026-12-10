import type { z } from 'zod';
import { DocumentationResponseError, VkApiError, VkHttpError } from '../errors.js';
import type { JsonResponse } from '../types.js';
import { vkResponseEnvelopeSchema } from '../schemas.js';

export function decodeVkResponse(response: JsonResponse): unknown {
  const envelope = vkResponseEnvelopeSchema.safeParse(response.body);

  if (envelope.success && envelope.data.error) {
    throw new VkApiError(envelope.data.error.error_code);
  }

  if (!response.ok) {
    throw new VkHttpError('HTTP_ERROR', response.status);
  }

  if (!envelope.success) {
    throw new VkHttpError('INVALID_RESPONSE');
  }

  return envelope.data.response;
}

export function validateDocumentationResponse<T>(value: unknown, schema: z.ZodType<T>): T {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new DocumentationResponseError();
  }

  return result.data;
}
