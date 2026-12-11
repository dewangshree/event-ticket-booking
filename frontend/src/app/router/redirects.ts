import type { Location } from 'react-router';
import type { Role } from '@/lib/api/types';

export interface RedirectState {
  from?: Pick<Location, 'pathname' | 'search' | 'hash'>;
}

export const homePathFor = (role: Role) => (role === 'ADMIN' ? '/admin/events' : '/');

const AUTH_PATHS = new Set(['/login', '/register']);

/**
 * Where to go after signing in. Only same-app absolute paths are honoured (no "//host" or
 * "https://" values), and never back to the auth screens, so the redirect can be neither
 * abused for open redirects nor loop.
 */
export function postLoginPath(state: unknown, role: Role): string {
  const from = (state as RedirectState | null)?.from;
  const pathname = from?.pathname;
  if (
    typeof pathname === 'string' &&
    pathname.startsWith('/') &&
    !pathname.startsWith('//') &&
    !AUTH_PATHS.has(pathname)
  ) {
    return `${pathname}${from?.search ?? ''}${from?.hash ?? ''}`;
  }
  return homePathFor(role);
}
