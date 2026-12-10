import { z } from 'zod';
import { MAX_ACCESS_TOKEN_LENGTH, MAX_AUTH_IDENTIFIER_LENGTH } from './constants.js';

export const jsonObjectSchema = z.record(z.string(), z.unknown());

export const vkResponseEnvelopeSchema = z
  .object({
    response: z.unknown().optional(),
    error: z.object({ error_code: z.number().int() }).optional(),
  })
  .refine((value) => (value.response !== undefined) !== (value.error !== undefined));

export const accessTokenSchema = z
  .string()
  .max(MAX_ACCESS_TOKEN_LENGTH)
  .refine((value) => value.trim().length > 0);

export const authIdentifierSchema = z
  .union([
    z.number().int().positive(),
    z
      .string()
      .max(MAX_AUTH_IDENTIFIER_LENGTH)
      .refine((value) => value.trim().length > 0),
  ])
  .transform(String);
