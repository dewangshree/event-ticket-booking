import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { ErrorState } from '@/components/shared/states';
import { getCurrentUser } from '@/features/auth/api';
import { queryKeys } from '@/lib/query/query-keys';
import { useAuthStore } from '@/stores/auth-store';
import { BrandMark } from '@/components/layout/brand';

/**
 * Restores a stored session before any route renders, so protected pages and role-specific
 * navigation never flash for the wrong user. A 401 here signs out via the API client.
 */
export function SessionGate() {
  const status = useAuthStore((s) => s.status);
  const restored = useAuthStore((s) => s.restored);
  const restoring = status === 'restoring';

  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: ({ signal }) => getCurrentUser(signal),
    enabled: restoring,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (restoring && me.data) restored(me.data);
  }, [restoring, me.data, restored]);

  if (!restoring) return <Outlet />;

  if (me.isError && me.error.status !== 401) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
        <ErrorState
          title="We could not restore your session"
          error={me.error}
          onRetry={() => void me.refetch()}
          retrying={me.isFetching}
        />
      </main>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh flex-col items-center justify-center gap-4"
    >
      <BrandMark className="size-10 animate-pulse" />
      <span className="text-sm text-muted">Restoring your session…</span>
    </div>
  );
}
