import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AppException } from '../../common/app.exception.js';
import type { Role } from '../../generated/prisma/enums.js';
import type { AuthUser } from '../auth.types.js';
import { RolesGuard } from './roles.guard.js';

function contextFor(user?: AuthUser): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  function requireRoles(roles: Role[] | undefined): void {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(roles);
  }

  it('allows routes without role restrictions', () => {
    requireRoles(undefined);

    expect(guard.canActivate(contextFor())).toBe(true);
  });

  it('allows users with a matching role', () => {
    requireRoles(['realtor', 'owner']);

    expect(guard.canActivate(contextFor({ id: '1', role: 'owner' }))).toBe(
      true,
    );
  });

  it('rejects users with another role', () => {
    requireRoles(['realtor', 'owner']);

    expect(() =>
      guard.canActivate(contextFor({ id: '1', role: 'tenant' })),
    ).toThrow(AppException);
  });

  it('rejects anonymous requests to restricted routes', () => {
    requireRoles(['tenant']);

    expect(() => guard.canActivate(contextFor())).toThrow(AppException);
  });
});
