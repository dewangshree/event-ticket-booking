import type { IncomingMessage, ServerResponse } from 'node:http';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { createLogger } from './logger';

type RequestListener = (req: IncomingMessage, res: ServerResponse) => void;

/**
 * Entry point for serverless hosting (the Vercel Function in /api). It builds the same
 * application as main.ts, with the same HTTP pipeline, but hands requests to Express instead of
 * listening on a port. The app is created once per instance and reused for later requests.
 */
let server: Promise<RequestListener> | undefined;

async function createServer(): Promise<RequestListener> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: createLogger(),
  });
  configureApp(app);
  await app.init();
  return app.getHttpAdapter().getInstance() as RequestListener;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  server ??= createServer().catch((error: unknown) => {
    server = undefined; // let the next request retry a failed start-up
    throw error;
  });
  const listener = await server;
  listener(req, res);
}
