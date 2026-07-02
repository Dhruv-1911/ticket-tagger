import { NestFactory, Reflector } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AppLogger } from './logger/logger.service';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { AppValidationPipe } from './common/pipes/validation.pipe';
import { AppConfig } from './config/configuration';
import { ConfigService } from '@nestjs/config';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  const configService = app.get(ConfigService<AppConfig>);
  const logger = app.get(AppLogger);
  const reflector = app.get(Reflector);

  // Use our Pino-based logger globally
  app.useLogger(logger);

  // Security
  app.use(helmet());

  const corsOrigins = configService.get<AppConfig['cors']>('cors')?.allowedOrigins ?? ['*'];
  app.enableCors({ origin: corsOrigins, credentials: true });

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // Global pipes, filters, interceptors
  app.useGlobalPipes(AppValidationPipe);
  app.useGlobalFilters(new HttpExceptionFilter(logger));
  app.useGlobalInterceptors(
    new LoggingInterceptor(logger),
    new TransformInterceptor(reflector),
  );

  // Swagger
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Ticket Auto-Tagger API')
    .setDescription(
      'Customer Support Ticket Auto-Tagger Service — creates, classifies, and manages support tickets using OpenAI.',
    )
    .setVersion('1.0')
    .addApiKey({ type: 'apiKey', in: 'header', name: 'X-API-Key' }, 'X-API-Key')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = configService.get<AppConfig['port']>('port') ?? 3000;
  await app.listen(port);

  logger.log(`🚀 Application running on http://localhost:${port}/api/v1`, 'Bootstrap');
  logger.log(`📖 Swagger UI at http://localhost:${port}/api/docs`, 'Bootstrap');
}

bootstrap().catch((err: unknown) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
