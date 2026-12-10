import type { LoginStatus, TokenStatus } from '@contracts';
import { VkApiError } from '../ApiService/errors.js';
import type { LoginFlow } from './CodeLoginFlow.js';
import type { AccessTokenManager } from './credentials/AccessTokenManager.js';

export { AuthRequiredError, CredentialStoreError } from './errors.js';

const INVALID_ACCESS_TOKEN_CODE = 5;

export class AuthService {
  private loggingOut?: Promise<void>;

  constructor(
    private readonly tokens: AccessTokenManager,
    private readonly flow: LoginFlow,
  ) {}

  start(): Promise<LoginStatus> {
    if (this.loggingOut) {
      return this.loggingOut.then(() => this.flow.status());
    }

    return this.flow.start();
  }

  status(waitSeconds = 0, signal?: AbortSignal): Promise<LoginStatus> {
    return this.flow.status(waitSeconds, signal);
  }

  getTokenStatus(): Promise<TokenStatus> {
    return this.tokens.getTokenStatus();
  }

  getValidAccessToken(): Promise<string> {
    return this.tokens.getValidAccessToken();
  }

  invalidateToken(accessToken: string): Promise<void> {
    return this.tokens.invalidateToken(accessToken);
  }

  async withAccessToken<T>(operation: (accessToken: string) => Promise<T>): Promise<T> {
    const accessToken = await this.tokens.getValidAccessToken();

    try {
      return await operation(accessToken);
    } catch (error) {
      if (error instanceof VkApiError && error.code === INVALID_ACCESS_TOKEN_CODE) {
        await this.tokens.invalidateToken(accessToken);
      }

      throw error;
    }
  }

  logout(): Promise<void> {
    if (this.loggingOut) {
      return this.loggingOut;
    }

    this.loggingOut = this.cancelLoginAndDeleteCredential().finally(() => {
      this.loggingOut = undefined;
    });

    return this.loggingOut;
  }

  async close(): Promise<void> {
    await this.flow.close();
    await this.loggingOut;
    await this.tokens.waitForPendingOperations();
  }

  private async cancelLoginAndDeleteCredential(): Promise<void> {
    await this.flow.cancel();
    await this.tokens.logout();
  }
}
