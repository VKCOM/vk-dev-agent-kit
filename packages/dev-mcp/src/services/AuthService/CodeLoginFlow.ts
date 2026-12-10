import type { LoginStage, LoginStatus, TokenStatus } from '@contracts';
import type { ApiService } from '../ApiService/ApiService.js';
import { AUTH_POLL_INTERVAL_MS } from '../ApiService/constants.js';
import type { AuthTokenResponse, CodeAuthChallengeResult } from '../ApiService/types.js';
import type { AccessTokenManager } from './credentials/AccessTokenManager.js';
import {
  AUTHORIZATION_TTL_MS,
  AUTH_REQUEST_TIMEOUT_MS,
  MAX_STATUS_WAIT_SECONDS,
  MILLISECONDS_PER_SECOND,
} from './constants.js';
import { CredentialStoreError, LoginError } from './errors.js';

export const CODE_LOGIN_TTL_MS = AUTHORIZATION_TTL_MS;

export interface CodeLoginFlowOptions {
  now?: () => number;
}

export type LoginFlow = Pick<CodeLoginFlow, 'start' | 'status' | 'cancel' | 'close'>;

type CodeAuthApi = Pick<ApiService, 'requestAuthChallenge' | 'pollAuthorization'>;
type ConsentChallenge = Extract<CodeAuthChallengeResult, { status: 'pending' }>;

interface PendingLogin {
  controller: AbortController;
  authorizationUrl?: string;
  expiresAt?: number;
  timer?: NodeJS.Timeout;
}

function waitForPollingInterval(milliseconds: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const finishWaiting = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', finishWaiting);
      resolve();
    };

    const timer = setTimeout(finishWaiting, milliseconds);
    timer.unref?.();
    signal.addEventListener('abort', finishWaiting, { once: true });
  });
}

export class CodeLoginFlow {
  private currentAttempt?: PendingLogin;
  private phase: LoginStatus['status'] = 'unauthorized';
  private failure?: LoginError;
  private testMode = false;
  private starting?: Promise<LoginStatus>;
  private disposed = false;
  private readonly now: () => number;
  private readonly backgroundTasks = new Set<Promise<void>>();
  private readonly statusObservers = new Set<() => void>();

  constructor(
    private readonly tokens: AccessTokenManager,
    private readonly api: CodeAuthApi,
    options: CodeLoginFlowOptions = {},
  ) {
    this.now = options.now ?? Date.now;
  }

  async start(): Promise<LoginStatus> {
    if (this.disposed) {
      return { status: 'cancelled', message: 'Sign-in was cancelled when the MCP process closed.' };
    }

    if (this.starting) {
      return this.starting;
    }

    if (this.currentAttempt) {
      return this.snapshot();
    }

    const attempt: PendingLogin = { controller: new AbortController() };
    this.currentAttempt = attempt;
    this.failure = undefined;
    this.starting = this.startAuthorizationAttempt(attempt).finally(() => {
      this.starting = undefined;
    });

    return this.starting;
  }

  async status(waitSeconds = 0, signal?: AbortSignal): Promise<LoginStatus> {
    if (this.phase === 'pending' && waitSeconds > 0 && !signal?.aborted) {
      await this.waitForStateChange(waitSeconds, signal);
    }

    if (this.canApplyStoredStatus()) {
      const storageFailure = await this.refreshStoredAuthorization();
      if (storageFailure) {
        return {
          status: 'failed',
          message: 'Could not read OS Keychain. Check storage access and retry vk_auth_status.',
          errorCode: storageFailure.code,
          stage: storageFailure.stage,
        };
      }
    }

    return this.snapshot();
  }

  snapshot(): LoginStatus {
    const status: LoginStatus = {
      status: this.phase,
      message: this.getStatusMessage(),
    };

    if (this.phase === 'pending' && this.currentAttempt) {
      status.authorizationUrl = this.currentAttempt.authorizationUrl;
      status.expiresAt = this.currentAttempt.expiresAt;
    }

    if (this.phase === 'authorized') {
      status.testMode = this.testMode;
    }

    if (this.failure) {
      status.errorCode = this.failure.code;
      status.stage = this.failure.stage;
    }

    return status;
  }

  async cancel(): Promise<void> {
    if (this.currentAttempt) {
      this.finishAttempt(this.currentAttempt, 'cancelled');
    }

    if (this.starting) {
      await Promise.allSettled([this.starting]);
    }

    while (this.backgroundTasks.size > 0) {
      await Promise.allSettled([...this.backgroundTasks]);
    }
  }

  async close(): Promise<void> {
    this.disposed = true;
    await this.cancel();
  }

  private async startAuthorizationAttempt(attempt: PendingLogin): Promise<LoginStatus> {
    try {
      const stored = await this.tokens.getTokenStatus();
      if (!this.isCurrentAttempt(attempt)) {
        return this.snapshot();
      }

      if (stored.authorized) {
        this.testMode = stored.testMode;
        this.finishAttempt(attempt, 'authorized');
        return this.snapshot();
      }

      this.testMode = false;
      const challenge = await this.api.requestAuthChallenge(attempt.controller.signal);
      if (!this.isCurrentAttempt(attempt)) {
        return this.snapshot();
      }

      if (challenge.status === 'authorized') {
        await this.persistAuthorizedToken(attempt, challenge.token);
      } else {
        this.startConsentPolling(attempt, challenge);
      }
    } catch (error) {
      this.failAttempt(attempt, error, 'get_auth_code');
    }

    return this.snapshot();
  }

  private startConsentPolling(attempt: PendingLogin, challenge: ConsentChallenge): void {
    const lifetimeMs =
      challenge.expiresAt === undefined
        ? CODE_LOGIN_TTL_MS
        : Math.min(CODE_LOGIN_TTL_MS, challenge.expiresAt - this.now());
    if (lifetimeMs <= 0) {
      this.finishAttempt(attempt, 'expired');
      return;
    }

    attempt.authorizationUrl = challenge.authorizationUrl;
    attempt.expiresAt = this.now() + lifetimeMs;
    attempt.timer = setTimeout(() => this.finishAttempt(attempt, 'expired'), lifetimeMs);
    attempt.timer.unref?.();
    this.phase = 'pending';

    const polling = this.pollUntilAuthorized(attempt, challenge.deviceId);
    this.backgroundTasks.add(polling);
    const removeCompletedTask = () => this.backgroundTasks.delete(polling);
    void polling.then(removeCompletedTask, removeCompletedTask);
  }

  private async pollUntilAuthorized(attempt: PendingLogin, deviceId: string): Promise<void> {
    let pollIntervalMs = AUTH_POLL_INTERVAL_MS;

    while (this.isCurrentAttempt(attempt)) {
      const waitMs = Math.min(pollIntervalMs, this.getRemainingConsentTime(attempt));
      await waitForPollingInterval(waitMs, attempt.controller.signal);
      if (!this.canContinuePolling(attempt)) {
        return;
      }

      try {
        const requestBudgetMs = Math.max(
          1,
          Math.min(AUTH_REQUEST_TIMEOUT_MS, this.getRemainingConsentTime(attempt)),
        );
        const result = await this.api.pollAuthorization(
          deviceId,
          attempt.controller.signal,
          requestBudgetMs,
        );
        if (!this.canContinuePolling(attempt)) {
          return;
        }

        this.failure = undefined;
        if (result.status === 'pending') {
          pollIntervalMs = result.pollIntervalMs;
        } else {
          await this.persistAuthorizedToken(attempt, result.token);
          pollIntervalMs = AUTH_POLL_INTERVAL_MS;
        }
      } catch (error) {
        if (!this.isCurrentAttempt(attempt)) {
          return;
        }

        if (error instanceof LoginError && error.code === 'NETWORK_ERROR') {
          this.failure = error;
        } else {
          this.failAttempt(attempt, error, 'code_auth_token');
        }
        pollIntervalMs = AUTH_POLL_INTERVAL_MS;
      }
    }
  }

  private getRemainingConsentTime(attempt: PendingLogin): number {
    return Math.max(0, (attempt.expiresAt ?? this.now()) - this.now());
  }

  private canContinuePolling(attempt: PendingLogin): boolean {
    if (!this.isCurrentAttempt(attempt)) {
      return false;
    }

    if (this.getRemainingConsentTime(attempt) === 0) {
      this.finishAttempt(attempt, 'expired');
      return false;
    }

    return true;
  }

  private async persistAuthorizedToken(
    attempt: PendingLogin,
    token: AuthTokenResponse,
  ): Promise<void> {
    clearTimeout(attempt.timer);

    try {
      await this.tokens.persist(token.accessToken, token.expiresIn, attempt.controller.signal);
    } catch {
      throw new LoginError('KEYCHAIN_ERROR', 'keychain');
    }

    if (this.isCurrentAttempt(attempt)) {
      this.testMode = false;
      this.failure = undefined;
      this.finishAttempt(attempt, 'authorized');
    }
  }

  private isCurrentAttempt(attempt: PendingLogin): boolean {
    return this.currentAttempt === attempt;
  }

  private finishAttempt(attempt: PendingLogin, phase: LoginStatus['status']): void {
    if (this.currentAttempt !== attempt) {
      return;
    }

    this.phase = phase;
    this.currentAttempt = undefined;
    clearTimeout(attempt.timer);
    attempt.controller.abort();

    for (const finishWaiting of [...this.statusObservers]) {
      finishWaiting();
    }
  }

  private failAttempt(attempt: PendingLogin, error: unknown, stage: LoginStage): void {
    if (!this.isCurrentAttempt(attempt)) {
      return;
    }

    this.failure = this.toLoginError(error, stage);
    const phase = this.failure.code === 'expired_token' ? 'expired' : 'failed';
    this.finishAttempt(attempt, phase);
  }

  private toLoginError(error: unknown, stage: LoginStage): LoginError {
    if (error instanceof LoginError) {
      return error;
    }

    if (error instanceof CredentialStoreError) {
      return new LoginError('KEYCHAIN_ERROR', 'keychain');
    }

    return new LoginError('AUTH_ERROR', stage);
  }

  private waitForStateChange(waitSeconds: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const finishWaiting = () => {
        clearTimeout(timer);
        this.statusObservers.delete(finishWaiting);
        signal?.removeEventListener('abort', finishWaiting);
        resolve();
      };

      const milliseconds = Math.min(MAX_STATUS_WAIT_SECONDS, waitSeconds) * MILLISECONDS_PER_SECOND;
      const timer = setTimeout(finishWaiting, milliseconds);
      this.statusObservers.add(finishWaiting);
      signal?.addEventListener('abort', finishWaiting, { once: true });
    });
  }

  private canApplyStoredStatus(): boolean {
    return !this.currentAttempt && !this.disposed;
  }

  private async refreshStoredAuthorization(): Promise<LoginError | undefined> {
    try {
      const stored = await this.tokens.getTokenStatus();
      if (this.canApplyStoredStatus()) {
        this.applyStoredStatus(stored);
      }
    } catch {
      if (this.canApplyStoredStatus()) {
        return new LoginError('KEYCHAIN_ERROR', 'keychain');
      }
    }

    return undefined;
  }

  private applyStoredStatus(stored: TokenStatus): void {
    this.testMode = stored.testMode;

    if (stored.authorized) {
      this.phase = 'authorized';
      this.failure = undefined;
      return;
    }

    if (this.phase === 'authorized') {
      this.phase = 'unauthorized';
    }
  }

  private getStatusMessage(): string {
    if (this.phase === 'authorized' && this.testMode) {
      return 'A test token was found in Keychain. Run auth logout before testing real sign-in.';
    }

    if (this.phase === 'pending' && this.failure?.code === 'NETWORK_ERROR') {
      return 'Could not reach VK. The MCP process is still waiting for sign-in; check status again.';
    }

    const messages: Record<LoginStatus['status'], string> = {
      unauthorized: 'Not signed in. Call vk_auth_login.',
      pending:
        'Open authorizationUrl in the browser and profile for your intended VK account. ' +
        'If needed, sign in to VK first, then approve application access. ' +
        'The MCP process waits for approval independently; check vk_auth_status with wait_seconds=25.',
      authorized:
        'The token was saved and read back from OS Keychain. Retry the documentation request.',
      failed:
        'Sign-in did not complete. Check errorCode and stage. Call vk_auth_login to try again.',
      expired: 'The sign-in attempt expired. Call vk_auth_login again.',
      cancelled: 'Sign-in was cancelled.',
    };

    return messages[this.phase];
  }
}
