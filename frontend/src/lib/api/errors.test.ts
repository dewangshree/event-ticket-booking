import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { ApiError, toApiError } from './errors';

const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;

function httpError(status: number, data: unknown, headers: Record<string, string> = {}): AxiosError {
  const response: AxiosResponse = {
    status,
    statusText: '',
    data,
    headers: new AxiosHeaders(headers),
    config,
  };
  return new AxiosError('Request failed', AxiosError.ERR_BAD_RESPONSE, config, {}, response);
}

describe('toApiError', () => {
  it('keeps the backend error code, message, details and request id', () => {
    const error = toApiError(
      httpError(
        409,
        {
          statusCode: 409,
          code: 'INSUFFICIENT_SEATS',
          message: 'Only 2 seat(s) available, 3 requested',
          path: '/api/events/x/book',
          timestamp: '2026-12-11T10:00:00.000Z',
        },
        { 'x-request-id': 'req-123' },
      ),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'INSUFFICIENT_SEATS',
      message: 'Only 2 seat(s) available, 3 requested',
      requestId: 'req-123',
      details: [],
    });
  });

  it('exposes validation details', () => {
    const error = toApiError(
      httpError(400, {
        statusCode: 400,
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details: ['code must be 3-40 characters of letters, digits and dashes'],
      }),
    );
    expect(error.details).toEqual(['code must be 3-40 characters of letters, digits and dashes']);
  });

  it('treats a response without the API error shape as a generic failure for its status', () => {
    const error = toApiError(httpError(502, '<html>Bad gateway</html>'));
    expect(error).toMatchObject({ status: 502, code: 'SERVICE_UNAVAILABLE' });
    expect(error.message).toMatch(/temporarily unavailable/i);
  });

  it('marks a request that got no response as a network failure whose outcome is unknown', () => {
    const error = toApiError(new AxiosError('Network Error', AxiosError.ERR_NETWORK, config, {}));
    expect(error).toMatchObject({ status: 0, code: 'NETWORK_ERROR', outcomeUnknown: true });
  });

  it('marks a timed-out request as a failure whose outcome is unknown', () => {
    const error = toApiError(new AxiosError('timeout', AxiosError.ECONNABORTED, config, {}));
    expect(error).toMatchObject({ code: 'TIMEOUT', outcomeUnknown: true });
  });

  it('recognises a cancelled request', () => {
    const error = toApiError(new AxiosError('canceled', AxiosError.ERR_CANCELED, config));
    expect(error.code).toBe('CANCELLED');
  });

  it('wraps unexpected non-HTTP errors without leaking internals', () => {
    const error = toApiError(new TypeError('x is undefined'));
    expect(error).toMatchObject({ status: 0, code: 'UNKNOWN_ERROR' });
    expect(error.message).not.toContain('undefined');
  });

  it('returns an existing ApiError unchanged', () => {
    const original = new ApiError({ status: 404, code: 'EVENT_NOT_FOUND', message: 'Event not found' });
    expect(toApiError(original)).toBe(original);
  });
});
