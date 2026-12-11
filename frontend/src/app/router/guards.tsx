import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { useDocumentTitle } from '@/hooks/use-document-title';
import type { Role } from '@/lib/api/types';
import { useAuthStore } from '@/stores/auth-store';
import { homePathFor, postLoginPath, type RedirectState } from './redirects';

/** Signed-in area. Anonymous visitors go to login, remembering where they were heading. */
export function RequireAuth() {
  const status = useAuthStore((s) => s.status);
  const reason = useAuthStore((s) => s.lastSignOutReason);
  const location = useLocation();

  if (status === 'anonymous') {
    // After a deliberate logout there is nothing to return to.
    const state: RedirectState | undefined = reason === 'user' ? undefined : { from: location };
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}

/** Login and registration. Signed-in users are sent on to where they were going. */
export function GuestOnly() {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  if (user) return <Navigate to={postLoginPath(location.state, user.role)} replace />;
  return <Outlet />;
}

/**
 * Role gate for admin pages. This only shapes the interface: the backend enforces roles on
 * every request and remains the security boundary.
 */
export function RequireRole({ role }: { role: Role }) {
  const user = useAuthStore((s) => s.user);
  if (user && user.role !== role) return <Forbidden home={homePathFor(user.role)} />;
  return <Outlet />;
}

function Forbidden({ home }: { home: string }) {
  useDocumentTitle('Access denied');
  return (
    <div className="mx-auto max-w-(--container-page) px-4 py-16 sm:px-6">
      <EmptyState
        icon={ShieldAlert}
        title="Admin access required"
        description="This area is for VenuePass administrators. If you think you should have access, contact an administrator."
        action={
          <Button asChild variant="outline">
            <Link to={home}>Back to events</Link>
          </Button>
        }
      />
    </div>
  );
}
