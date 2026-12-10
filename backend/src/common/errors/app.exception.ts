import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from './error-code';

export interface ErrorBody {
  code: ErrorCode;
  message: string;
  details?: string[];
}

/**
 * Base exception for expected, domain-level failures. Carries an HTTP status and a
 * stable error code; the global filter turns it into the public error response.
 */
export class AppException extends HttpException {
  constructor(status: HttpStatus, code: ErrorCode, message: string, details?: string[]) {
    super({ code, message, details } satisfies ErrorBody, status);
  }
}

export class NotFoundError extends AppException {
  constructor(code: ErrorCode, message: string) {
    super(HttpStatus.NOT_FOUND, code, message);
  }
}

export class ConflictError extends AppException {
  constructor(code: ErrorCode, message: string) {
    super(HttpStatus.CONFLICT, code, message);
  }
}

export class ValidationError extends AppException {
  constructor(message: string, details: string[] = [message]) {
    super(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_FAILED, message, details);
  }
}
