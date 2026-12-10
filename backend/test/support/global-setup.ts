import { execSync } from 'node:child_process';
import { TEST_DATABASE_URL } from './test-env';
import { assertIsTestDatabase } from './database';

/**
 * Applies all Prisma migrations to the dedicated test database once per run,
 * so integration tests always exercise the real schema (constraints included).
 */
export default function globalSetup(): void {
  assertIsTestDatabase(TEST_DATABASE_URL);
  execSync('npx prisma migrate deploy', {
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
}
