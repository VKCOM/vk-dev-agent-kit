import { z } from 'zod';

export const searchFragmentsSchema = z.object({
  title: z.union([z.string(), z.array(z.string())]).optional(),
  content: z.union([z.string(), z.array(z.string())]).optional(),
});

const searchItemSchema = z.object({
  title: z.string(),
  description: z.string(),
  page_id: z.string(),
  is_hidden: z.boolean(),
  url: z.string(),
  search_fragments: z.union([searchFragmentsSchema, z.tuple([])]).optional(),
});

export const docSearchResponseSchema = z.object({
  total_count: z.number().int().nonnegative(),
  items: z.array(searchItemSchema),
});

const sharedPageFields = {
  title: z.string(),
  description: z.string(),
  path: z.string(),
  page_id: z.string(),
  is_hidden: z.boolean().default(false),
  redirect_to: z.string().optional(),
};

const methodParameterSchema = z.object({
  name: z.string(),
  type: z.string(),
  description: z.string(),
  is_required: z.boolean(),
  default_value: z.string().optional(),
});

const methodErrorSchema = z.object({
  title: z.string(),
  description: z.string(),
});

export const articleContentsSchema = z.object({
  ...sharedPageFields,
  type: z.literal('article'),
  text: z.string(),
});

export const methodContentsSchema = z.object({
  ...sharedPageFields,
  type: z.literal('method'),
  text: z.string(),
  params_common_description: z.string().optional(),
  result_description: z.string().optional(),
  params: z.array(methodParameterSchema).default([]),
  errors: z.array(methodErrorSchema).default([]),
});

export const docPageResponseSchema = z.object({
  code: z.literal(200),
  page: z.discriminatedUnion('type', [
    z.object({ type: z.literal('article'), contents: articleContentsSchema }),
    z.object({ type: z.literal('method'), contents: methodContentsSchema }),
  ]),
});
