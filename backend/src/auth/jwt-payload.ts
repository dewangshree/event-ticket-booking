import { Role } from '@prisma/client';

/** Claims carried in our access tokens. Kept minimal: identity and role only. */
export interface JwtPayload {
  sub: string;
  role: Role;
}
