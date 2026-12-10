import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { createValidationPipe } from './common/validation/validation.pipe';
import { Environment } from './config/environment';

const MAX_JSON_BODY = '100kb';

/**
 * Cross-cutting HTTP configuration shared by `main.ts` and the integration tests,
 * so tests exercise exactly the same pipeline as production.
 */
export function configureApp(app: INestApplication): INestApplication {
  const expressApp = app as NestExpressApplication;
  const config = app.get<ConfigService<Environment, true>>(ConfigService);

  expressApp.disable('x-powered-by');
  expressApp.set('trust proxy', config.get('TRUST_PROXY', { infer: true }));
  expressApp.useBodyParser('json', { limit: MAX_JSON_BODY });
  app.use(helmet());
  app.enableCors({
    origin: config.get('CORS_ORIGINS', { infer: true }),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
  setUpSwagger(app);
  return app;
}

function setUpSwagger(app: INestApplication): void {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Event Ticket Booking API')
      .setDescription(
        'Register/login to obtain a JWT, then send it as `Authorization: Bearer <token>`. ' +
          'Errors share one shape: `{ statusCode, code, message, details?, path, timestamp }`; ' +
          'branch on `code`. Money is returned as 2-decimal strings.',
      )
      .setVersion('1.0.0')
      .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'bearer')
      .build(),
  );
  SwaggerModule.setup('api/docs', app, document, {
    jsonDocumentUrl: 'api/docs-json',
    swaggerOptions: { persistAuthorization: true },
  });
}
