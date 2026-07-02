import { ValidationPipe } from '@nestjs/common';

/** Project-standard ValidationPipe: whitelist, transform, forbid unknown fields */
export const AppValidationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: { enableImplicitConversion: false },
});
