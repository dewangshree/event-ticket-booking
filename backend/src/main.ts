import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { createLogger } from './logger';

async function bootstrap(): Promise<void> {
  const logger = createLogger();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger });
  configureApp(app);

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
  logger.log(`API listening on port ${port} (docs at /api/docs)`, 'Bootstrap');
}

void bootstrap();
