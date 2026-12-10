import { Role } from '@prisma/client';

/** The caller of a request, resolved from a verified JWT and the current database record. */
export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}
