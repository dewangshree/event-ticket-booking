import { isAxiosError } from 'axios';

/** Error codes produced by the backend (docs/API_CONTRACT.md) plus client-side transport codes. */
export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'EVENT_NOT_FOUND'
  | 'BOOKING_NOT_FOUND'
  | 'EMAIL_ALREADY_REGISTERED'
  | 'EVENT_CODE_TAKEN'
  | 'EVENT_ALREADY_STARTED'
  | 'EVENT_SOLD_OUT'
  | 'INSUFFICIENT_SEATS'
  | 'EVENT_HAS_ACTIVE_BOOKINGS'
  | 'BOOKING_ALREADY_CANCELLED'
  | 'CONFLICT'
  | 'PAYLOAD_TOO_LARGE'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE'
  // Client-side only
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'CANCELLED'
  | 'UNKNOWN_ERROR';

interface ApiErrorInit {
  status: number;
  code: ApiErrorCode;
  message: string;
  details?: string[];
  requestId?: string | undefined;
  outcomeUnknown?: boolean;
}

/**
 * The single error type every API call rejects with. UI code branches on `code` and shows
 * `message`; it never inspects Axios internals.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: string[];
  readonly requestId: string | undefined;
  /**
   * True when the request may have reached the server but no answer arrived (network drop,
   * timeout). For a write such as a booking the change may or may not have happened, so it
   * must not be retried blindly.
   */
  readonly outcomeUnknown: boolean;

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? [];
    this.requestId = init.requestId;
    this.outcomeUnknown = init.outcomeUnknown ?? false;
  }
}

interface BackendErrorBody {
  statusCode: number;
  code: ApiErrorCode;
  message: string;
  details?: string[];
}

function isBackendErrorBody(value: unknown): value is BackendErrorBody {
  if (typeof value !== 'object' || value === null) return false;
  const body = value as Record<string, unknown>;
  return typeof body.code === 'string' && typeof body.message === 'string';
}

const FALLBACK_BY_STATUS: Record<number, Pick<ApiErrorInit, 'code' | 'message'>> = {
  400: { code: 'VALIDATION_FAILED', message: 'The request was not valid.' },
  401: { code: 'UNAUTHENTICATED', message: 'Please sign in to continue.' },
  403: { code: 'FORBIDDEN', message: 'You do not have permission to do that.' },
  404: { code: 'NOT_FOUND', message: 'We could not find what you were looking for.' },
  409: { code: 'CONFLICT', message: 'That change conflicts with the current state. Please refresh.' },
  413: { code: 'PAYLOAD_TOO_LARGE', message: 'The request was too large.' },
  429: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts. Please wait a moment and try again.' },
};

const UNAVAILABLE = {
  code: 'SERVICE_UNAVAILABLE',
  message: 'VenuePass is temporarily unavailable. Please try again in a moment.',
} as const;

function fallbackFor(status: number): Pick<ApiErrorInit, 'code' | 'message'> {
  if (status >= 500)
    return status === 500
      ? { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side. Please try again.' }
      : UNAVAILABLE;
  return (
    FALLBACK_BY_STATUS[status] ?? {
      code: 'UNKNOWN_ERROR',
      message: 'Something went wrong. Please try again.',
    }
  );
}

/** Converts anything thrown by an API call into an ApiError. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (!isAxiosError(error)) {
    return new ApiError({
      status: 0,
      code: 'UNKNOWN_ERROR',
      message: 'Something went wrong. Please try again.',
    });
  }

  if (error.code === 'ERR_CANCELED') {
    return new ApiError({ status: 0, code: 'CANCELLED', message: 'The request was cancelled.' });
  }

  const { response } = error;
  if (!response) {
    const timedOut = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
    return new ApiError({
      status: 0,
      code: timedOut ? 'TIMEOUT' : 'NETWORK_ERROR',
      message: timedOut
        ? 'The server took too long to respond.'
        : 'We could not reach VenuePass. Check your connection and try again.',
      outcomeUnknown: true,
    });
  }

  const requestIdHeader: unknown = response.headers['x-request-id'];
  const requestId = typeof requestIdHeader === 'string' ? requestIdHeader : undefined;

  if (isBackendErrorBody(response.data)) {
    return new ApiError({
      status: response.status,
      code: response.data.code,
      message: response.data.message,
      details: Array.isArray(response.data.details) ? response.data.details : [],
      requestId,
    });
  }

  return new ApiError({ status: response.status, ...fallbackFor(response.status), requestId });
}
