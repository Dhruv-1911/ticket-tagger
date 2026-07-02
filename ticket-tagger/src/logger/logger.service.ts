import { Injectable, LoggerService } from '@nestjs/common';
import pino, { Logger } from 'pino';

@Injectable()
export class AppLogger implements LoggerService {
  private readonly logger: Logger;

  constructor() {
    const isDev = process.env['NODE_ENV'] !== 'production';

    this.logger = pino({
      level: isDev ? 'debug' : 'info',
      ...(isDev && {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
        },
      }),
    });
  }

  /** Log info-level message */
  log(message: string, context?: string): void {
    this.logger.info({ context }, message);
  }

  /** Log error-level message with optional stack trace */
  error(message: string, trace?: string, context?: string): void {
    this.logger.error({ context, trace }, message);
  }

  /** Log warn-level message */
  warn(message: string, context?: string): void {
    this.logger.warn({ context }, message);
  }

  /** Log debug-level message */
  debug(message: string, context?: string): void {
    this.logger.debug({ context }, message);
  }

  /** Log verbose/trace-level message */
  verbose(message: string, context?: string): void {
    this.logger.trace({ context }, message);
  }

  /** Log a structured object at info level */
  logObject(obj: Record<string, unknown>, message: string): void {
    this.logger.info(obj, message);
  }
}
