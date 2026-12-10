// Must stay the first local import: it configures the app before AppModule is loaded.
import './support/behind-one-proxy';
import request from 'supertest';
import { createTestApp, TestContext } from './support/test-app';

/**
 * Behind one trusted proxy, the client address is the right-most X-Forwarded-For entry
 * (the one the proxy appended). Anything the client wrote further left is ignored.
 */
describe('Client identification behind a reverse proxy (TRUST_PROXY=1)', () => {
  let ctx: TestContext;

  const loginFrom = (forwardedFor: string) =>
    request(ctx.app.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', forwardedFor)
      .send({ email: 'brute@example.com', password: 'Guess1234' });

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('rate-limits each real client separately', async () => {
    await loginFrom('203.0.113.1').expect(401);
    await loginFrom('203.0.113.1').expect(401);
    await loginFrom('203.0.113.1').expect(429);

    await loginFrom('203.0.113.2').expect(401);
  });

  it('cannot be bypassed by spoofing addresses left of the proxy-added one', async () => {
    await loginFrom('198.51.100.1, 203.0.113.9').expect(401);
    await loginFrom('198.51.100.2, 203.0.113.9').expect(401);

    await loginFrom('198.51.100.3, 203.0.113.9').expect(429);
  });
});
