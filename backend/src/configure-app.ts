import { INestApplication } from '@nestjs/common';

/**
 * Cross-cutting HTTP configuration shared by `main.ts` and the integration tests,
 * so tests exercise exactly the same pipeline as production.
 */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  return app;
}
