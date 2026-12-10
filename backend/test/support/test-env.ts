/**
 * Environment for integration tests. Values can be overridden from the shell / CI
 * (e.g. TEST_DATABASE_URL), but default to the local docker-compose / dev setup.
 */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://ticketing:ticketing@localhost:5432/ticketing_test?schema=public';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_SECRET ??= 'test-only-secret-that-is-long-enough-1234567890';
process.env.JWT_EXPIRES_IN ??= '15m';
process.env.BCRYPT_ROUNDS ??= '4';
process.env.AUTH_THROTTLE_LIMIT ??= '1000';
process.env.LOG_LEVEL ??= 'error';
