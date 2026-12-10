import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { resetDatabase } from './support/database';
import { createTestApp, TestContext } from './support/test-app';
import { createUser, DEFAULT_PASSWORD } from './support/users';

describe('Authentication', () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  describe('POST /api/auth/login', () => {
    it('returns a signed JWT and safe user details for valid credentials', async () => {
      const user = await createUser(ctx, { email: 'ravi@example.com' });

      const response = await http()
        .post('/api/auth/login')
        .send({ email: 'ravi@example.com', password: DEFAULT_PASSWORD })
        .expect(200);

      expect(response.body).toEqual({
        accessToken: expect.any(String),
        user: expect.objectContaining({ id: user.id, email: 'ravi@example.com', role: 'CUSTOMER' }),
      });
      expect(JSON.stringify(response.body)).not.toMatch(/password/i);
      const claims = new JwtService().decode<{ sub: string; role: string; exp: number }>(
        response.body.accessToken,
      );
      expect(claims).toMatchObject({ sub: user.id, role: 'CUSTOMER', exp: expect.any(Number) });
    });

    it('accepts the email in any letter case', async () => {
      await createUser(ctx, { email: 'ravi@example.com' });

      await http()
        .post('/api/auth/login')
        .send({ email: ' Ravi@Example.com', password: DEFAULT_PASSWORD })
        .expect(200);
    });

    it('rejects a wrong password and an unknown email with the same generic 401', async () => {
      await createUser(ctx, { email: 'ravi@example.com' });

      const wrongPassword = await http()
        .post('/api/auth/login')
        .send({ email: 'ravi@example.com', password: 'Wrong1234' })
        .expect(401);
      const unknownEmail = await http()
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: DEFAULT_PASSWORD })
        .expect(401);

      expect(wrongPassword.body).toMatchObject({ code: 'INVALID_CREDENTIALS' });
      expect(unknownEmail.body.code).toBe(wrongPassword.body.code);
      expect(unknownEmail.body.message).toBe(wrongPassword.body.message);
    });

    it('rejects a malformed login request with 400', async () => {
      const response = await http().post('/api/auth/login').send({ email: 'nope' }).expect(400);

      expect(response.body.code).toBe('VALIDATION_FAILED');
    });
  });

  describe('protected endpoints (GET /api/auth/me)', () => {
    const secret = () => process.env.JWT_SECRET as string;

    it('returns the current user for a valid token', async () => {
      const user = await createUser(ctx);
      const login = await http()
        .post('/api/auth/login')
        .send({ email: user.email, password: DEFAULT_PASSWORD });

      const response = await http()
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${login.body.accessToken}`)
        .expect(200);

      expect(response.body).toMatchObject({ id: user.id, email: user.email, role: 'CUSTOMER' });
    });

    it('rejects requests without a token', async () => {
      const response = await http().get('/api/auth/me').expect(401);

      expect(response.body.code).toBe('UNAUTHENTICATED');
    });

    it.each([
      ['a malformed token', 'Bearer not-a-jwt'],
      ['a non-bearer scheme', 'Basic dXNlcjpwYXNz'],
    ])('rejects %s', async (_case, header) => {
      await http().get('/api/auth/me').set('Authorization', header).expect(401);
    });

    it('rejects a token signed with a different secret', async () => {
      const user = await createUser(ctx);
      const forged = new JwtService({ secret: 'some-other-secret-that-is-long-enough!!' }).sign({
        sub: user.id,
        role: 'ADMIN',
      });

      await http().get('/api/auth/me').set('Authorization', `Bearer ${forged}`).expect(401);
    });

    it('rejects an expired token', async () => {
      const user = await createUser(ctx);
      const expired = new JwtService({ secret: secret() }).sign({
        sub: user.id,
        role: user.role,
        exp: Math.floor(Date.now() / 1000) - 60,
      });

      await http().get('/api/auth/me').set('Authorization', `Bearer ${expired}`).expect(401);
    });

    it('rejects a valid token whose user no longer exists', async () => {
      const ghost = new JwtService({ secret: secret() }).sign({
        sub: '00000000-0000-4000-8000-000000000000',
        role: 'CUSTOMER',
      });

      await http().get('/api/auth/me').set('Authorization', `Bearer ${ghost}`).expect(401);
    });
  });
});
