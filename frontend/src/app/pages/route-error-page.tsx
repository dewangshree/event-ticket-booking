import { RotateCw, TriangleAlert } from 'lucide-react';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Button } from '@/components/ui/button';
import { useDocumentTitle } from '@/hooks/use-document-title';

/** Last-resort error boundary for the route tree: recoverable, and never shows a stack trace. */
export function RouteErrorPage() {
  const error = useRouteError();
  useDocumentTitle('Something went wrong');
  // Stale chunks after a redeploy surface as failed dynamic imports; a reload fixes them.
  const chunkFailed =
    error instanceof TypeError &&
    /dynamically imported module|Importing a module script/i.test(error.message);
  if (!isRouteErrorResponse(error)) console.error(error);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <span className="mb-5 inline-flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger">
        <TriangleAlert aria-hidden className="size-6" />
      </span>
      <h1 className="text-title">Something went wrong</h1>
      <p className="mt-3 text-muted">
        {chunkFailed
          ? 'A newer version of VenuePass is available. Reload to continue.'
          : 'An unexpected error stopped this page from loading. Your bookings are not affected.'}
      </p>
      <Button className="mt-6" onClick={() => window.location.reload()}>
        <RotateCw aria-hidden />
        Reload page
      </Button>
    </main>
  );
}
