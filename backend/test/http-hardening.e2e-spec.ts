import request from 'supertest';
import { createTestApp, TestContext } from './support/test-app';

describe('HTTP hardening and API documentation', () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  describe('OpenAPI', () => {
    it('publishes a public OpenAPI document describing every required endpoint', async () => {
      const response = await http().get('/api/docs-json').expect(200);
      const paths = Object.keys(response.body.paths as object);

      expect(paths).toEqual(
        expect.arrayContaining([
          '/api/auth/register',
          '/api/auth/login',
          '/api/events',
          '/api/events/search',
          '/api/events/{id}',
          '/api/events/{id}/book',
          '/api/events/{id}/add-seats',
          '/api/bookings/me',
          '/api/bookings/{id}/cancel',
          '/api/health',
        ]),
      );
      expect(response.body.components.securitySchemes).toHaveProperty('bearer');
    });

    it('serves the interactive Swagger UI', async () => {
      await http().get('/api/docs').expect(200).expect('Content-Type', /html/);
    });
  });

  describe('security headers', () => {
    it('sets protective headers and hides the framework', async () => {
      const response = await http().get('/api/health');

      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBeDefined();
      expect(response.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('CORS', () => {
    it('allows the configured frontend origin', async () => {
      const response = await http().get('/api/health').set('Origin', 'http://localhost:5173');

      expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    });

    it('does not allow other origins', async () => {
      const response = await http().get('/api/health').set('Origin', 'https://evil.example.com');

      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('request handling', () => {
    it('rejects oversized JSON bodies with 413 PAYLOAD_TOO_LARGE', async () => {
      const response = await http()
        .post('/api/auth/login')
        .send({ email: 'a@example.com', password: 'x'.repeat(200 * 1024) })
        .expect(413);

      expect(response.body.code).toBe('PAYLOAD_TOO_LARGE');
    });

    it('rejects malformed JSON with 400', async () => {
      const response = await http()
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": ')
        .expect(400);

      expect(response.body.code).toBe('VALIDATION_FAILED');
    });

    it('answers unknown routes with the standard 404 error shape', async () => {
      const response = await http().get('/api/does-not-exist').expect(404);

      expect(response.body).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
    });
  });

  describe('request correlation id', () => {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

    it('assigns an X-Request-Id to every response', async () => {
      const response = await http().get('/api/health');

      expect(response.headers['x-request-id']).toMatch(uuidPattern);
    });

    it('keeps a well-formed id supplied by the reverse proxy', async () => {
      const response = await http()
        .get('/api/does-not-exist')
        .set('X-Request-Id', '3f2a9c1be4d84b0f9a1e2c3d4b5a6f70');

      expect(response.headers['x-request-id']).toBe('3f2a9c1be4d84b0f9a1e2c3d4b5a6f70');
    });

    it.each([
      ['containing spaces', 'abc def'],
      ['too long', 'a'.repeat(129)],
    ])('replaces a supplied id %s (log-injection safety)', async (_case, value) => {
      const response = await http().get('/api/health').set('X-Request-Id', value);

      expect(response.headers['x-request-id']).toMatch(uuidPattern);
    });
  });
});
