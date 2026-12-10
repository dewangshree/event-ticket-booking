import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { TestContext } from './test-app';

export const DEFAULT_PASSWORD = 'Secret123';

let sequence = 0;

/** Inserts a user directly (fast) with a known password. */
export async function createUser(
  ctx: TestContext,
  overrides: Partial<Pick<User, 'name' | 'email' | 'role'>> = {},
): Promise<User> {
  sequence += 1;
  return ctx.prisma.user.create({
    data: {
      name: overrides.name ?? `User ${sequence}`,
      email: overrides.email ?? `user${sequence}-${Date.now()}@example.com`,
      role: overrides.role ?? Role.CUSTOMER,
      passwordHash: await bcrypt.hash(DEFAULT_PASSWORD, 4),
    },
  });
}

/** Logs in through the real endpoint and returns the bearer token. */
export async function loginAs(ctx: TestContext, user: User): Promise<string> {
  const response = await request(ctx.app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: user.email, password: DEFAULT_PASSWORD })
    .expect(200);
  return (response.body as { accessToken: string }).accessToken;
}

export interface Actor {
  user: User;
  token: string;
}

export async function createActor(ctx: TestContext, role: Role = Role.CUSTOMER): Promise<Actor> {
  const user = await createUser(ctx, { role });
  return { user, token: await loginAs(ctx, user) };
}
