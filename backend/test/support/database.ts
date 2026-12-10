import { PrismaClient } from '@prisma/client';

/**
 * Safety net: destructive test cleanup must never run against a dev/prod database.
 * Only databases whose name ends with `_test` are accepted.
 */
export function assertIsTestDatabase(url: string): void {
  const databaseName = new URL(url).pathname.replace(/^\//, '');
  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `Refusing to run destructive tests against non-test database "${databaseName}"`,
    );
  }
}

/** Removes all rows from application tables, keeping the migrated schema. */
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  assertIsTestDatabase(process.env.DATABASE_URL ?? '');
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "bookings", "events", "users" CASCADE');
}
