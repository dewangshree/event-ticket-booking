import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { ErrorCode } from '../errors/error-code';

export interface ErrorResponse {
  statusCode: number;
  code: string;
  message: string;
  details?: string[];
  path: string;
  timestamp: string;
}

type ErrorShape = Pick<ErrorResponse, 'statusCode' | 'code' | 'message' | 'details'>;

/** Default codes for framework exceptions that do not carry our own `code`. */
const CODE_BY_STATUS: Record<number, ErrorCode> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.VALIDATION_FAILED,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHENTICATED,
  [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
  [HttpStatus.CONFLICT]: ErrorCode.CONFLICT,
  [HttpStatus.PAYLOAD_TOO_LARGE]: ErrorCode.PAYLOAD_TOO_LARGE,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.TOO_MANY_REQUESTS,
};

/**
 * Converts every thrown error into one predictable JSON shape.
 * Unexpected errors are logged with their stack but never leak internals to clients.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const shape = this.toErrorShape(exception);
    if (shape.statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.originalUrl.split('?')[0]} failed (request ${(request as Request & { id?: string }).id ?? 'n/a'})`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorResponse = {
      ...shape,
      path: request.originalUrl.split('?')[0],
      timestamp: new Date().toISOString(),
    };
    response.status(shape.statusCode).json(body);
  }

  private toErrorShape(exception: unknown): ErrorShape {
    if (exception instanceof HttpException) return this.fromHttpException(exception);
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.fromPrismaError(exception);
    }
    if (exception instanceof Prisma.PrismaClientInitializationError) {
      return serviceUnavailable(); // database unreachable while (re)connecting
    }
    if (isExposedClientError(exception)) {
      // e.g. body-parser: payload too large, malformed JSON
      return {
        statusCode: exception.status,
        code: CODE_BY_STATUS[exception.status] ?? ErrorCode.VALIDATION_FAILED,
        message: exception.message,
      };
    }
    return internalError();
  }

  private fromHttpException(exception: HttpException): ErrorShape {
    const statusCode = exception.getStatus();
    const payload = exception.getResponse();
    const fallbackCode =
      CODE_BY_STATUS[statusCode] ??
      (statusCode >= 500 ? ErrorCode.INTERNAL_ERROR : ErrorCode.CONFLICT);

    if (statusCode >= 500) return internalError();
    if (typeof payload === 'string') return { statusCode, code: fallbackCode, message: payload };

    const { code, message, details } = payload as {
      code?: string;
      message?: string | string[];
      details?: string[];
    };
    return {
      statusCode,
      code: code ?? fallbackCode,
      message: Array.isArray(message)
        ? 'Request validation failed'
        : (message ?? exception.message),
      ...(details ? { details } : Array.isArray(message) ? { details: message } : {}),
    };
  }

  /** Maps known database errors that escaped the services to safe HTTP responses. */
  private fromPrismaError(error: Prisma.PrismaClientKnownRequestError): ErrorShape {
    switch (error.code) {
      case 'P2002':
        return {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
          message: 'A record with the same unique value already exists',
        };
      case 'P1001': // database server unreachable
      case 'P1002': // database server timed out
      case 'P1017': // database server closed the connection
      case 'P2024': // timed out waiting for a pooled connection
      case 'P2028': // interactive transaction could not start/finish in time
        return serviceUnavailable();
      case 'P2025':
        return {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
          message: 'The requested resource was not found',
        };
      default:
        return internalError();
    }
  }
}

/** Errors created with `http-errors` (used by Express middleware) that are safe to expose. */
function isExposedClientError(
  error: unknown,
): error is { status: number; message: string; expose: true } {
  if (typeof error !== 'object' || error === null) return false;
  const { status, expose } = error as { status?: unknown; expose?: unknown };
  return expose === true && typeof status === 'number' && status >= 400 && status < 500;
}

/** Transient database unavailability or saturation: the client may retry. */
function serviceUnavailable(): ErrorShape {
  return {
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    code: ErrorCode.SERVICE_UNAVAILABLE,
    message: 'The service is temporarily unavailable, please retry shortly',
  };
}

function internalError(): ErrorShape {
  return {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    code: ErrorCode.INTERNAL_ERROR,
    message: 'An unexpected error occurred',
  };
}
