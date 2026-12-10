import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { AuthenticatedRequest } from '../../auth/decorators/current-user.decorator';
import { RequestWithId } from './request-id.middleware';

/**
 * One structured line per request: request id, method, path (no query string), status, duration and
 * the authenticated user id. Bodies and headers are never logged (they carry secrets).
 */
@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: Request, response: Response, next: NextFunction): void {
    const startedAt = process.hrtime.bigint();
    response.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
      const entry = {
        requestId: (request as RequestWithId).id,
        method: request.method,
        path: request.originalUrl.split('?')[0],
        status: response.statusCode,
        durationMs: Math.round(durationMs * 10) / 10,
        userId: (request as AuthenticatedRequest).user?.id,
      };
      // Passing the object (not a string) lets the JSON logger emit it as nested fields.
      if (response.statusCode >= 500) this.logger.error(entry);
      else if (response.statusCode >= 400) this.logger.warn(entry);
      else this.logger.log(entry);
    });
    next();
  }
}
