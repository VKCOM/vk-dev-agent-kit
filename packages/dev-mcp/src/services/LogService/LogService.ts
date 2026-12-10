export type Logger = Pick<LogService, 'debug' | 'info' | 'warn' | 'error'>;

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: LogLevel[] = ['debug', 'info', 'warn', 'error'];
const LOG_PREFIX = '[dev-mcp]';

export class LogService {
  constructor(
    private readonly minimumLevel: LogLevel,
    private readonly output: Pick<NodeJS.WriteStream, 'write'> = process.stderr,
  ) {}

  debug(message: string, metadata?: Record<string, unknown>): void {
    this.writeLogEntry('debug', message, metadata);
  }

  info(message: string, metadata?: Record<string, unknown>): void {
    this.writeLogEntry('info', message, metadata);
  }

  warn(message: string, metadata?: Record<string, unknown>): void {
    this.writeLogEntry('warn', message, metadata);
  }

  error(message: string, metadata?: Record<string, unknown>): void {
    this.writeLogEntry('error', message, metadata);
  }

  private writeLogEntry(
    level: LogLevel,
    message: string,
    metadata?: Record<string, unknown>,
  ): void {
    if (!this.isLevelEnabled(level)) {
      return;
    }

    const details = metadata ? ` ${JSON.stringify(metadata)}` : '';
    this.output.write(`${LOG_PREFIX} [${level}] ${message}${details}\n`);
  }

  private isLevelEnabled(level: LogLevel): boolean {
    return LOG_LEVELS.indexOf(level) >= LOG_LEVELS.indexOf(this.minimumLevel);
  }
}
