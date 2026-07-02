import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AppLogger } from '../../logger/logger.service';

interface ErrorResponse {
  status: number;
  message: string;
  data: '';
  error: string;
}

@Catch()
@Injectable()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const raw = exception.getResponse();

      if (typeof raw === 'string') {
        message = raw;
      } else if (typeof raw === 'object' && raw !== null) {
        const resp = raw as Record<string, unknown>;
        if (Array.isArray(resp['message'])) {
          message = (resp['message'] as string[]).join('; ');
        } else {
          message = (resp['message'] as string | undefined) ?? message;
        }
      }

      // Build human-readable error phrase from status code name
      error = HttpStatus[statusCode]?.replace(/_/g, ' ') ?? 'Error';
    }

    this.logger.error(
      `${request.method} ${request.url} → ${statusCode}: ${message}`,
      undefined,
      'HttpExceptionFilter',
    );

    const body: ErrorResponse = {
      status: statusCode,
      message,
      data: '',
      error,
    };

    response.status(statusCode).json(body);
  }
}
