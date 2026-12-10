// Must stay the first local import: it lowers the limit before AppModule is loaded.
import './support/low-auth-throttle-limit';
import request from 'supertest';
import { createTestApp, TestContext } from './support/test-app';

/** Runs in its own app instance with a limit of 3 attempts per window. */
describe('Auth rate limiting', () => {
  let ctx: TestContext;

  beforeAll(async () => {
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

  it('ignores X-Forwarded-For when no proxy is trusted, so it cannot reset the limit', async () => {
    const response = await request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', '192.0.2.123')
      .send({ email: 'brute@example.com', password: 'Guess1234' })
      .expect(429);

    expect(response.body.code).toBe('TOO_MANY_REQUESTS');
  });

  it('does not throttle the health endpoint', async () => {
    for (let i = 0; i < 5; i += 1) {
      await request(ctx.app.getHttpServer()).get('/api/health').expect(200);
    }
  });
});
