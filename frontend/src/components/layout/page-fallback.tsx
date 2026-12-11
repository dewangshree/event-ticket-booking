import { Skeleton } from '@/components/ui/skeleton';

/** Suspense fallback while a lazily loaded page chunk downloads. Mirrors the page header layout. */
export function PageFallback() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="mx-auto max-w-(--container-page) px-4 py-10 sm:px-6"
    >
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-3 h-9 w-72 max-w-full" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
    </div>
  );
}
