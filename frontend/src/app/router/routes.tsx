import { lazy, Suspense } from 'react';
import { Navigate, Outlet, type RouteObject } from 'react-router';
import { AppShell } from '@/components/layout/app-shell';
import { PageFallback } from '@/components/layout/page-fallback';
import { RouteErrorPage } from '@/app/pages/route-error-page';
import { GuestOnly, RequireAuth, RequireRole } from './guards';
import { SessionGate } from './session-gate';

// Route-level code splitting: each area downloads only when first visited. Admin code never
// reaches customers' browsers unless they navigate there.
const LoginPage = lazy(() => import('@/features/auth/pages/login-page'));
const RegisterPage = lazy(() => import('@/features/auth/pages/register-page'));
const DiscoverPage = lazy(() => import('@/features/events/pages/discover-page'));
const MyBookingsPage = lazy(() => import('@/features/bookings/pages/my-bookings-page'));
const AdminEventsPage = lazy(() => import('@/features/admin/pages/admin-events-page'));
const CreateEventPage = lazy(() => import('@/features/admin/pages/create-event-page'));
const NotFoundPage = lazy(() => import('@/app/pages/not-found-page'));

function GuestSuspense() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Outlet />
    </Suspense>
  );
}

export const appRoutes: RouteObject[] = [
  {
    element: <SessionGate />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          {
            element: <GuestSuspense />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'register', element: <RegisterPage /> },
            ],
          },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              { index: true, element: <DiscoverPage /> },
              { path: 'bookings', element: <MyBookingsPage /> },
              {
                path: 'admin',
                element: <RequireRole role="ADMIN" />,
                children: [
                  { index: true, element: <Navigate to="events" replace /> },
                  { path: 'events', element: <AdminEventsPage /> },
                  { path: 'events/new', element: <CreateEventPage /> },
                ],
              },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
];
