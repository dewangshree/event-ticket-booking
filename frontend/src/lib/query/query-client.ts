import { QueryClient } from '@tanstack/react-query';
import { toApiError, type ApiError } from '@/lib/api/errors';

const MAX_READ_RETRIES = 2;

/**
 * Reads retry only on transient failures (network, timeout, 5xx). 4xx answers are final.
 * Mutations never retry automatically: a booking whose response was lost may already exist.
 */
export function shouldRetryRead(failureCount: number, error: unknown): boolean {
  const apiError = toApiError(error);
  if (apiError.code === 'CANCELLED') return false;
  if (apiError.status >= 400 && apiError.status < 500) return false;
  return failureCount < MAX_READ_RETRIES;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: shouldRetryRead,
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false },
    },
  });
}

declare module '@tanstack/react-query' {
  interface Register {
    /** Every query/mutation rejects with ApiError (the API client normalises all failures). */
    defaultError: ApiError;
  }
}
