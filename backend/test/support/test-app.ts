import { INestApplication } from '@nestjs/common';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/configure-app';
import { PrismaService } from '../../src/database/prisma.service';

export interface TestContext {
  app: INestApplication;
  prisma: PrismaService;
}

/**
 * Boots the real application (real PostgreSQL, real guards/pipes/filters) for HTTP tests.
 * `customise` lets a test override providers, e.g. to inject a fixed clock.
 */
export async function createTestApp(
  customise: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
): Promise<TestContext> {
  const moduleRef = await customise(Test.createTestingModule({ imports: [AppModule] })).compile();
  // Logging is silenced: some tests deliberately provoke 4xx/5xx responses.
  const app = configureApp(moduleRef.createNestApplication({ logger: false }));
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}
