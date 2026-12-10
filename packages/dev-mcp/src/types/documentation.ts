import type { z } from 'zod';
import type {
  articleContentsSchema,
  docPageResponseSchema,
  docSearchResponseSchema,
  methodContentsSchema,
  searchFragmentsSchema,
} from '../services/ApiService/documentationSchemas.js';

export type DocSearchFragments = z.infer<typeof searchFragmentsSchema>;
export type DocSearchResponse = z.infer<typeof docSearchResponseSchema>;
export type DocSearchItem = DocSearchResponse['items'][number];
export type DocArticleContents = z.infer<typeof articleContentsSchema>;
export type DocMethodContents = z.infer<typeof methodContentsSchema>;
export type DocPageContents = DocArticleContents | DocMethodContents;
export type DocPageResponse = z.infer<typeof docPageResponseSchema>;

export interface SearchDocumentationParams {
  query: string;
  lang: string;
  count: number;
  offset: number;
}

export interface SearchResultItem {
  title: string;
  description: string;
  page_id: string;
  url: string;
  snippet: string;
}

export interface SearchOutcome {
  totalCount: number;
  items: SearchResultItem[];
}
