import { SetMetadata } from '@nestjs/common';

export const IS_PAGINATED_KEY = 'isPaginated';

/** Mark a route as returning a paginated response — TransformInterceptor will nest items + meta inside data */
export const PaginatedResponse = (): MethodDecorator =>
  SetMetadata(IS_PAGINATED_KEY, true);
