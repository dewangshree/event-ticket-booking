import request from 'supertest';
import { createTestApp, TestContext } from './support/test-app';

describe('GET /api/health', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('is public and reports the API and database as healthy', async () => {
    const response = await request(ctx.app.getHttpServer()).get('/api/health').expect(200);

    expect(response.body).toEqual({
      status: 'ok',
      database: 'up',
      uptimeSeconds: expect.any(Number),
      timestamp: expect.any(String),
    });
  });

  it('does not leak configuration or secrets', async () => {
    const response = await request(ctx.app.getHttpServer()).get('/api/health');

    const body = JSON.stringify(response.body);
    expect(body).not.toContain('postgresql://');
    expect(body).not.toContain(process.env.JWT_SECRET);
  });
});
