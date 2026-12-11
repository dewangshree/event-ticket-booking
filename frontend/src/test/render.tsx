import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AppProviders } from '@/app/providers/app-providers';
import { appRoutes } from '@/app/router/routes';
import type { User } from '@/lib/api/types';
import { createQueryClient } from '@/lib/query/query-client';
import { resetAuthStore, SESSION_STORAGE_KEY } from '@/stores/auth-store';
import { fakeToken } from './fixtures';
import { http, HttpResponse, server } from './server';

interface RenderAppOptions {
  /** Starts with a stored session for this user, restored through GET /api/auth/me. */
  as?: User;
}

/** Renders the real application (providers + route tree) at `path`, like a fresh page load. */
export function renderApp(path: string, { as }: RenderAppOptions = {}) {
  if (as) {
    sessionStorage.setItem(SESSION_STORAGE_KEY, fakeToken());
    server.use(http.get('*/api/auth/me', () => HttpResponse.json(as)));
  }
  resetAuthStore();

  const queryClient = createQueryClient();
  // Tests should fail fast instead of waiting for retry back-off.
  queryClient.setDefaultOptions({
    ...queryClient.getDefaultOptions(),
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  const user = userEvent.setup();
  const view = render(
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { user, router, queryClient, ...view };
}
