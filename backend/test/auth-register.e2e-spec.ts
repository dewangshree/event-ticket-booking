import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { resetDatabase } from './support/database';
import { createTestApp, TestContext } from './support/test-app';

describe('POST /api/auth/register', () => {
  let ctx: TestContext;
  const validRegistration = {
    name: 'Asha Verma',
    email: 'asha@example.com',
    password: 'Secret123',
  };

  const register = (body: object) =>
    request(ctx.app.getHttpServer()).post('/api/auth/register').send(body);

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('registers a customer and returns an access token with safe user details', async () => {
    const response = await register(validRegistration).expect(201);

    expect(response.body).toEqual({
      accessToken: expect.any(String),
      user: {
        id: expect.any(String),
        name: 'Asha Verma',
        email: 'asha@example.com',
        role: 'CUSTOMER',
        createdAt: expect.any(String),
      },
    });
    expect(JSON.stringify(response.body)).not.toMatch(/password/i);
  });

  it('stores a bcrypt hash, never the plain password', async () => {
    await register(validRegistration).expect(201);

    const user = await ctx.prisma.user.findUniqueOrThrow({ where: { email: 'asha@example.com' } });
    expect(user.passwordHash).not.toBe(validRegistration.password);
    await expect(bcrypt.compare(validRegistration.password, user.passwordHash)).resolves.toBe(true);
  });

  it('normalises the email address (trimmed, lower-case)', async () => {
    const response = await register({ ...validRegistration, email: '  Asha@Example.COM ' }).expect(
      201,
    );

    expect(response.body.user.email).toBe('asha@example.com');
  });

  it('rejects a duplicate email regardless of letter case with 409', async () => {
    await register(validRegistration).expect(201);

    const response = await register({ ...validRegistration, email: 'ASHA@example.com' }).expect(
      409,
    );

    expect(response.body).toMatchObject({
      statusCode: 409,
      code: 'EMAIL_ALREADY_REGISTERED',
      message: expect.any(String),
      path: '/api/auth/register',
    });
    await expect(ctx.prisma.user.count()).resolves.toBe(1);
  });

  it.each([
    ['missing name', { email: 'a@example.com', password: 'Secret123' }],
    ['blank name', { name: '   ', email: 'a@example.com', password: 'Secret123' }],
    ['invalid email', { name: 'Asha', email: 'not-an-email', password: 'Secret123' }],
    ['missing password', { name: 'Asha', email: 'a@example.com' }],
    [
      'password shorter than 8 characters',
      { name: 'Asha', email: 'a@example.com', password: 'Ab1' },
    ],
    ['password without a digit', { name: 'Asha', email: 'a@example.com', password: 'OnlyLetters' }],
    ['password without a letter', { name: 'Asha', email: 'a@example.com', password: '12345678' }],
    [
      'password longer than 72 bytes',
      { name: 'Asha', email: 'a@example.com', password: `A1${'x'.repeat(80)}` },
    ],
  ])('rejects %s with 400 VALIDATION_FAILED', async (_case, body) => {
    const response = await register(body).expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_FAILED',
      details: expect.arrayContaining([expect.any(String)]),
    });
    await expect(ctx.prisma.user.count()).resolves.toBe(0);
  });

  it('prevents privilege escalation: a client-supplied role is rejected and no admin is created', async () => {
    const response = await register({ ...validRegistration, role: 'ADMIN' }).expect(400);

    expect(response.body.code).toBe('VALIDATION_FAILED');
    await expect(ctx.prisma.user.count({ where: { role: 'ADMIN' } })).resolves.toBe(0);
  });
});
