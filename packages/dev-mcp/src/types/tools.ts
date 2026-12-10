import type { AuthService } from '@services/AuthService';
import type { DocumentationService } from '@services/DocumentationService';
import type { LogService } from '@services/LogService';

export type AuthToolsService = Pick<AuthService, 'start' | 'status'>;

export type DocumentationToolsService = Pick<DocumentationService, 'search' | 'getPage'>;

export interface AuthToolDependencies {
  auth: AuthToolsService;
  signal?: AbortSignal;
}

export interface DocumentationToolDependencies {
  documentation: DocumentationToolsService;
  logger: Pick<LogService, 'error'>;
  signal?: AbortSignal;
}

export interface ToolDependencies extends AuthToolDependencies, DocumentationToolDependencies {}
