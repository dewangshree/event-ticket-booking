import { create } from 'zustand';
import type { AuthResponse, User } from '@/lib/api/types';
import { isTokenUsable } from '@/lib/jwt';

/**
 * Authentication is the one piece of shared client state, so it lives in a small Zustand store.
 * Server data (events, bookings) stays in TanStack Query and is never copied here.
 *
 * Token storage trade-off (see docs/FRONTEND.md): the backend issues a 1-hour bearer JWT and no
 * refresh token, so to survive a page refresh the token must be stored somewhere. It is kept in
 * sessionStorage: it survives reloads of the tab but is discarded when the tab closes and is not
 * shared across tabs. Like any script-readable storage it is exposed to XSS, which is mitigated by
 * a strict Content-Security-Policy, React's escaping (no dangerouslySetInnerHTML) and the short
 * token lifetime. An httpOnly cookie would need backend changes that are out of scope.
 */

export const SESSION_STORAGE_KEY = 'venuepass.session';

export type AuthStatus = 'restoring' | 'authenticated' | 'anonymous';
export type SignOutReason = 'user' | 'expired';

interface AuthState {
  token: string | null;
  user: User | null;
  status: AuthStatus;
  /** Set when the session ended on its own, so the login screen can explain why. */
  lastSignOutReason: SignOutReason | null;
  signIn: (auth: AuthResponse) => void;
  restored: (user: User) => void;
  signOut: (reason: SignOutReason) => void;
}

function readStoredToken(): string | null {
  try {
    const token = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (token && isTokenUsable(token)) return token;
    if (token) sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Storage can be unavailable (privacy mode); the user simply signs in again.
  }
  return null;
}

function writeStoredToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(SESSION_STORAGE_KEY, token);
    else sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore: the session then lasts only for this page load.
  }
}

function initialState(): Pick<AuthState, 'token' | 'user' | 'status' | 'lastSignOutReason'> {
  const token = readStoredToken();
  return { token, user: null, status: token ? 'restoring' : 'anonymous', lastSignOutReason: null };
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  ...initialState(),
  signIn: ({ accessToken, user }) => {
    writeStoredToken(accessToken);
    set({ token: accessToken, user, status: 'authenticated', lastSignOutReason: null });
  },
  restored: (user) => set({ user, status: 'authenticated' }),
  signOut: (reason) => {
    if (get().status === 'anonymous' && !get().token) return;
    writeStoredToken(null);
    set({ token: null, user: null, status: 'anonymous', lastSignOutReason: reason });
  },
}));

/** Re-reads storage; used by tests to simulate a fresh page load. */
export function resetAuthStore() {
  useAuthStore.setState(initialState());
}
