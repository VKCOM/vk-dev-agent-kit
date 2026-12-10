import { registerAuthTools, registerGetPageTool, registerSearchDocsTool } from '@tools';
import { ApiService, AuthService, DocumentationService, LogService, type Logger } from '@services';
import { CodeLoginFlow, AccessTokenManager, KeychainCredentialStore } from '@services/AuthService';
import { McpServer, type Transport } from '@modelcontextprotocol/server';
import type { SkillsExtension } from '@modelcontextprotocol/server/ext/skills';
import type { ServerConfig } from './config.js';
import { packageInfo } from './packageInfo.js';
import { SERVER_INSTRUCTIONS } from '@prompts';
import type { ToolDependencies } from '@contracts';
import { withDeadline } from '@utils';

export class Application {
  readonly auth: AuthService;

  private readonly api: ApiService;
  private readonly documentation: DocumentationService;
  private readonly protocol: McpServer;
  private readonly lifetime = new AbortController();
  private pendingStart?: Promise<void>;
  private pendingClose?: Promise<void>;

  constructor(
    private readonly config: ServerConfig,
    private readonly logger: Logger = new LogService(config.logLevel),
    private readonly skills?: SkillsExtension,
  ) {
    this.api = this.createApiService();
    this.auth = this.createAuthService();
    this.documentation = new DocumentationService(this.auth, this.api);
    this.protocol = this.createProtocolServer();
  }

  get protocolServer(): McpServer {
    return this.protocol;
  }

  start(transport: Transport): Promise<void> {
    if (this.pendingClose) {
      return Promise.reject(new Error('The application is already closed.'));
    }

    this.pendingStart ??= this.protocol.connect(transport);

    return this.pendingStart;
  }

  close(): Promise<void> {
    this.pendingClose ??= Promise.resolve().then(() => this.closeWithDeadline());

    return this.pendingClose;
  }

  private createApiService(): ApiService {
    return new ApiService({
      apiHost: this.config.api.host,
      apiVersion: this.config.api.version,
      timeoutMs: this.config.api.timeoutMs,
      headers: this.config.api.headers,
      logger: this.logger,
      clientId: this.config.auth.clientId,
    });
  }

  private createAuthService(): AuthService {
    const authConfig = this.config.auth;
    const store = new KeychainCredentialStore({ service: authConfig.keychainService });
    const tokens = new AccessTokenManager(store, { profile: `code:${authConfig.clientId}` });

    return new AuthService(tokens, new CodeLoginFlow(tokens, this.api));
  }

  private createProtocolServer(): McpServer {
    const protocol = new McpServer(packageInfo, { instructions: SERVER_INSTRUCTIONS });
    this.registerTools(protocol);
    this.skills?.attach(protocol);

    protocol.server.onclose = () => {
      void this.close().catch(() => this.logger.error('Failed to close the MCP connection.'));
    };

    return protocol;
  }

  private registerTools(protocol: McpServer): void {
    const dependencies: ToolDependencies = {
      auth: this.auth,
      documentation: this.documentation,
      logger: this.logger,
      signal: this.lifetime.signal,
    };

    registerSearchDocsTool(protocol, dependencies);
    registerGetPageTool(protocol, dependencies);
    registerAuthTools(protocol, dependencies);
  }

  private async closeWithDeadline(): Promise<void> {
    this.lifetime.abort();
    await withDeadline(
      this.closeOwnedResources(),
      this.config.shutdownTimeoutMs,
      'Application shutdown timed out.',
    );
  }

  private async closeOwnedResources(): Promise<void> {
    const results = await Promise.allSettled([
      Promise.resolve().then(() => this.auth.close()),
      this.closeProtocolAfterStartup(),
    ]);

    if (results.some((result) => result.status === 'rejected')) {
      throw new Error('Failed to shut down the application.');
    }
  }

  private async closeProtocolAfterStartup(): Promise<void> {
    try {
      await this.pendingStart;
    } catch {}

    await this.protocol.close();
  }
}
