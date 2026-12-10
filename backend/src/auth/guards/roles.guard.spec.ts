import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { AppException } from '../../common/errors/app.exception';
import { RolesGuard } from './roles.guard';

function contextFor(user?: { role: Role }): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflectorReturning = (roles?: Role[]) =>
    ({ getAllAndOverride: () => roles }) as unknown as Reflector;

  it('allows any authenticated user when the route declares no roles', () => {
    const guard = new RolesGuard(reflectorReturning(undefined));

    expect(guard.canActivate(contextFor({ role: Role.CUSTOMER }))).toBe(true);
  });

  it('allows a user holding one of the required roles', () => {
    const guard = new RolesGuard(reflectorReturning([Role.ADMIN]));

    expect(guard.canActivate(contextFor({ role: Role.ADMIN }))).toBe(true);
  });

  it('forbids a user without the required role with 403 FORBIDDEN', () => {
    const guard = new RolesGuard(reflectorReturning([Role.ADMIN]));

    expect(() => guard.canActivate(contextFor({ role: Role.CUSTOMER }))).toThrow(AppException);
    try {
      guard.canActivate(contextFor({ role: Role.CUSTOMER }));
    } catch (error) {
      expect((error as AppException).getStatus()).toBe(403);
    }
  });

  it('forbids when no user is present on a role-restricted route', () => {
    const guard = new RolesGuard(reflectorReturning([Role.ADMIN]));

    expect(() => guard.canActivate(contextFor(undefined))).toThrow(AppException);
  });
});
