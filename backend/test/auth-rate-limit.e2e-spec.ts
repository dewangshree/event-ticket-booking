import request from 'supertest';
import type { TestContext } from './support/test-app';

/**
 * Runs in its own app instance with a tiny limit. The env var is set before the app
 * module is loaded because configuration is read once at start-up.
 */
describe('Auth rate limiting', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    process.env.AUTH_THROTTLE_LIMIT = '3';
    const { createTestApp } = await import('./support/test-app');
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('answers 429 TOO_MANY_REQUESTS once a client exceeds the login attempt limit', async () => {
    const attempt = () =>
      request(ctx.app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'brute@example.com', password: 'Guess1234' });

    for (let i = 0; i < 3; i += 1) await attempt().expect(401);
    const blocked = await attempt().expect(429);

    expect(blocked.body.code).toBe('TOO_MANY_REQUESTS');
  });

  it('does not throttle the health endpoint', async () => {
    for (let i = 0; i < 5; i += 1) {
      await request(ctx.app.getHttpServer()).get('/api/health').expect(200);
    }
  });
});
