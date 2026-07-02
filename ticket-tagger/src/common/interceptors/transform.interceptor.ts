import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, Observable } from 'rxjs';
import { Response } from 'express';
import { IS_PAGINATED_KEY } from '../decorators/paginated-response.decorator';

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
  error: string;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<T>> {
    const isPaginated = this.reflector.getAllAndOverride<boolean>(IS_PAGINATED_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const res = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((payload: T) => {
        const statusCode = res.statusCode;
        return {
          status: statusCode,
          message: 'Success',
          data: isPaginated ? payload : payload,
          error: '',
        };
      }),
    );
  }
}
