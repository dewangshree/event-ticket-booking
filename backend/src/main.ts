import { ConsoleLogger, LogLevel } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { LOG_LEVELS } from './config/environment';

/** Enables every level up to and including the configured one (e.g. "log" -> error, warn, log). */
function enabledLogLevels(configured = process.env.LOG_LEVEL ?? 'log'): LogLevel[] {
  const index = LOG_LEVELS.indexOf(configured as (typeof LOG_LEVELS)[number]);
  return LOG_LEVELS.slice(0, index === -1 ? 3 : index + 1);
}

async function bootstrap(): Promise<void> {
  const logger = new ConsoleLogger({
    // Machine-readable JSON lines in production, colourful text locally.
    json: process.env.NODE_ENV === 'production',
    logLevels: enabledLogLevels(),
  });
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger });
  configureApp(app);

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
  logger.log(`API listening on port ${port} (docs at /api/docs)`, 'Bootstrap');
}

void bootstrap();
