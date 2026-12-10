import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

export const REQUEST_ID_HEADER = 'X-Request-Id';
/** Accept proxy-generated ids (Nginx $request_id is 32 hex chars) but nothing log-unsafe. */
const SAFE_REQUEST_ID = /^[A-Za-z0-9-]{1,128}$/;

export type RequestWithId = Request & { id?: string };

/**
 * Correlates logs across Nginx and the API: reuses a well-formed X-Request-Id from the
 * proxy, otherwise generates one, and echoes it on the response.
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(request: RequestWithId, response: Response, next: NextFunction): void {
    const incoming = request.header(REQUEST_ID_HEADER);
    const id = incoming && SAFE_REQUEST_ID.test(incoming) ? incoming : randomUUID();
    request.id = id;
    response.setHeader(REQUEST_ID_HEADER, id);
    next();
  }
}
