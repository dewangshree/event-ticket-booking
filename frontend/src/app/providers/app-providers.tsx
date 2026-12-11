import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { createQueryClient } from '@/lib/query/query-client';
import { useAuthStore } from '@/stores/auth-store';

interface AppProvidersProps {
  children: ReactNode;
  /** Injected by tests; the app creates its own. */
  queryClient?: QueryClient;
}

export function AppProviders({ children, queryClient: injected }: AppProvidersProps) {
  const [queryClient] = useState(() => injected ?? createQueryClient());

  // Cached server data belongs to one account. Whenever the session token changes (sign-in,
  // sign-out, expiry) drop every cached query so nothing leaks between users.
  useEffect(
    () =>
      useAuthStore.subscribe((state, previous) => {
        if (state.token !== previous.token) queryClient.clear();
      }),
    [queryClient],
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="top-right"
        closeButton
        toastOptions={{
          classNames: {
            toast: 'rounded-md! border-line! bg-surface! text-ink! shadow-raised! font-sans!',
            description: 'text-muted!',
            success: '[&_[data-icon]]:text-primary!',
            error: '[&_[data-icon]]:text-danger!',
          },
        }}
      />
    </QueryClientProvider>
  );
}
