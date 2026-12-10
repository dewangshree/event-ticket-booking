import { User } from '@prisma/client';
import { UserResponseDto } from './user-response.dto';

/** The only shape in which a user ever leaves the API: no password hash, no internals. */
export function toUserResponse(user: User): UserResponseDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}
