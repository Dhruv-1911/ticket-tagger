import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request, Response } from 'express';
import { AppLogger } from '../../logger/logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: AppLogger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const { method, url, ip } = req;
    const start = Date.now();

    this.logger.logObject(
      { method, url, ip, timestamp: new Date().toISOString() },
      'Incoming request',
    );

    return next.handle().pipe(
      tap(() => {
        const durationMs = Date.now() - start;
        this.logger.logObject(
          { method, url, statusCode: res.statusCode, durationMs },
          'Outgoing response',
        );
      }),
    );
  }
}
