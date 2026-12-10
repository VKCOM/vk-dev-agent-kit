#!/usr/bin/env node
import { Command } from 'commander';
import { fileURLToPath } from 'node:url';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { loadSkills } from '@modelcontextprotocol/server/ext/skills/node';
import { SkillsExtension } from '@modelcontextprotocol/server/ext/skills';
import { Application } from './Application.js';
import { ConfigurationError, loadConfig } from './config.js';
import { packageInfo } from './packageInfo.js';
import type { AuthService } from '@services/AuthService';
import { LogService, type Logger } from '@services/LogService';
import type { LoginStatus } from '@contracts';
import { describeError, sourceSkillFiles, withDeadline } from '@utils';

const LOGIN_STATUS_WAIT_SECONDS = 25;

function registerShutdownHandlers(
  application: { close(): Promise<void> },
  logger: Logger,
  timeoutMs: number,
): () => void {
  const removeListeners = () => {
    process.removeListener('SIGINT', shutdown);
    process.removeListener('SIGTERM', shutdown);
    process.stdin.removeListener('end', shutdown);
    process.stdin.removeListener('close', shutdown);
  };

  const shutdown = () => {
    void withDeadline(application.close(), timeoutMs, 'MCP server shutdown timed out.').then(
      removeListeners,
      () => {
        removeListeners();
        logger.error('Failed to shut down the MCP server.');
        process.exit(1);
      },
    );
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  process.stdin.once('end', shutdown);
  process.stdin.once('close', shutdown);

  return removeListeners;
}

async function handleServeCommand(): Promise<void> {
  const config = loadConfig();
  const logger = new LogService(config.logLevel);
  const fromSource = import.meta.url.endsWith('.ts');
  const skillsDirectory = fileURLToPath(
    new URL(fromSource ? '../../dev-skills/' : './skills/', import.meta.url),
  );
  const skills = fromSource
    ? await SkillsExtension.load(sourceSkillFiles(skillsDirectory), { strict: true })
    : await loadSkills(skillsDirectory, { strict: true });
  const applications: Application[] = [];
  const connection = serveStdio(
    () => {
      const application = new Application(config, logger, skills);
      applications.push(application);
      return application.protocolServer;
    },
    {
      legacy: 'serve',
      onerror: () => logger.error('MCP transport failed.'),
    },
  );
  registerShutdownHandlers(
    {
      async close() {
        const results = await Promise.allSettled([
          connection.close(),
          ...applications.map((application) => application.close()),
        ]);
        if (results.some((result) => result.status === 'rejected')) {
          throw new Error('Failed to shut down the MCP server.');
        }
      },
    },
    logger,
    config.shutdownTimeoutMs,
  );
  logger.info(`${packageInfo.name} v${packageInfo.version} started (stdio)`);
}

function printAuthorizationLink(status: LoginStatus): void {
  if (!status.authorizationUrl) {
    return;
  }

  process.stdout.write(
    'Open the link in the browser and profile for your intended VK account. ' +
      'If needed, sign in to VK first, then approve application access:\n',
  );
  process.stdout.write(`${status.authorizationUrl}\n`);
}

async function waitForAuthorization(auth: AuthService): Promise<LoginStatus> {
  let status = await auth.start();
  printAuthorizationLink(status);

  while (status.status === 'pending') {
    status = await auth.status(LOGIN_STATUS_WAIT_SECONDS);
  }

  return status;
}

async function handleLoginCommand(): Promise<void> {
  const config = loadConfig();
  const logger = new LogService(config.logLevel);
  const application = new Application(config, logger);
  const auth = application.auth;
  const cancelLogin = () => {
    void application.close().catch(() => {
      logger.error('Failed to shut down the MCP server.');
      process.exit(1);
    });
  };

  process.once('SIGINT', cancelLogin);
  process.once('SIGTERM', cancelLogin);

  try {
    const status = await waitForAuthorization(auth);
    process.stdout.write(`${status.message}\n`);

    if (status.errorCode) {
      logger.error('Authorization failed.', { stage: status.stage, code: status.errorCode });
    }

    if (status.status !== 'authorized') {
      process.exitCode = 1;
    }
  } finally {
    process.removeListener('SIGINT', cancelLogin);
    process.removeListener('SIGTERM', cancelLogin);
    await application.close();
  }
}

async function handleStatusCommand(): Promise<void> {
  const application = new Application(loadConfig());
  const auth = application.auth;

  try {
    const status = await auth.getTokenStatus();
    process.stdout.write(
      status.authorized ? 'Locally authorized.\n' : 'Not authorized. Run: dev-mcp auth login\n',
    );

    if (status.testMode) {
      process.stdout.write('A test credential is stored; VK API requests are blocked.\n');
    }

    if (status.expiresAt) {
      process.stdout.write(`Expires at: ${new Date(status.expiresAt).toISOString()}\n`);
    } else if (status.authorized) {
      process.stdout.write('Expiry is unknown. Token validity has not been checked with VK.\n');
    }
  } finally {
    await application.close();
  }
}

async function handleLogoutCommand(): Promise<void> {
  const application = new Application(loadConfig());
  const auth = application.auth;

  try {
    await auth.logout();
    process.stdout.write(
      'The local credential has been deleted. This does not revoke the VK token ' +
        'or stop authorization in other processes.\n',
    );
  } finally {
    await application.close();
  }
}

const program = new Command();
program
  .name('dev-mcp')
  .description('MCP server for dev.vk.ru documentation')
  .version(packageInfo.version);
program
  .command('serve', { isDefault: true })
  .description('Start the MCP server over stdio')
  .action(handleServeCommand);

const authCommand = program.command('auth').description('Manage VK authorization');
authCommand
  .command('login')
  .description('Sign in through a browser and store the credential in the OS keychain')
  .action(handleLoginCommand);
authCommand
  .command('status')
  .description('Show local authorization status without exposing the token')
  .action(handleStatusCommand);
authCommand
  .command('logout')
  .description('Delete the local credential; stop other MCP instances first')
  .action(handleLogoutCommand);

program.parseAsync(process.argv).catch((error: unknown) => {
  const message =
    error instanceof ConfigurationError ? error.message : describeError(error).message;
  new LogService('error').error(message);
  process.exitCode = 1;
});
