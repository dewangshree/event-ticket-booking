import {
  ArgumentsHost,
  ForbiddenException,
  HttpStatus,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter, ErrorResponse } from './all-exceptions.filter';

function createHost() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ method: 'GET', originalUrl: '/api/things?x=1' }),
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;
  return { host, status, body: () => json.mock.calls[0][0] as ErrorResponse };
}

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('db failure', { code, clientVersion: 'test' });

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  beforeAll(() => jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined));

  it('hides the details of unexpected errors behind a generic 500', () => {
    const { host, status, body } = createHost();

    filter.catch(new Error('password=hunter2 at db.internal:5432'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(body()).toMatchObject({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    });
    expect(JSON.stringify(body())).not.toContain('hunter2');
  });

  it('does not expose messages of framework 5xx exceptions', () => {
    const { host, body } = createHost();

    filter.catch(new InternalServerErrorException('secret internals'), host);

    expect(body().message).toBe('An unexpected error occurred');
  });

  it('assigns a default code to framework exceptions and strips the query string from the path', () => {
    const { host, body } = createHost();

    filter.catch(new ForbiddenException(), host);

    expect(body()).toMatchObject({ statusCode: 403, code: 'FORBIDDEN', path: '/api/things' });
  });

  it.each([
    ['P2002', 409, 'CONFLICT'],
    ['P2025', 404, 'NOT_FOUND'],
    ['P1001', 503, 'SERVICE_UNAVAILABLE'],
    ['P1002', 503, 'SERVICE_UNAVAILABLE'],
    ['P1017', 503, 'SERVICE_UNAVAILABLE'],
    ['P2024', 503, 'SERVICE_UNAVAILABLE'],
    ['P2028', 503, 'SERVICE_UNAVAILABLE'],
    ['P2034', 500, 'INTERNAL_ERROR'],
  ])('maps Prisma error %s to %i %s', (prismaCode, statusCode, code) => {
    const { host, status, body } = createHost();

    filter.catch(prismaError(prismaCode), host);

    expect(status).toHaveBeenCalledWith(statusCode);
    expect(body().code).toBe(code);
    expect(body().message).not.toContain('db failure');
  });

  it('honours client errors raised by Express middleware such as body-parser', () => {
    const { host, status, body } = createHost();
    const tooLarge = Object.assign(new Error('request entity too large'), {
      status: 413,
      expose: true,
    });

    filter.catch(tooLarge, host);

    expect(status).toHaveBeenCalledWith(413);
    expect(body()).toMatchObject({
      code: 'PAYLOAD_TOO_LARGE',
      message: 'request entity too large',
    });
  });

  it('does not trust middleware errors that are not marked as exposable', () => {
    const { host, status } = createHost();

    filter.catch(Object.assign(new Error('internal'), { status: 400, expose: false }), host);

    expect(status).toHaveBeenCalledWith(500);
  });

  it('reports a database that cannot be reached at start-up/reconnect as 503', () => {
    const { host, status, body } = createHost();

    filter.catch(
      new Prisma.PrismaClientInitializationError("Can't reach database server at db:5432", 'test'),
      host,
    );

    expect(status).toHaveBeenCalledWith(503);
    expect(body().code).toBe('SERVICE_UNAVAILABLE');
    expect(body().message).not.toContain('db:5432');
  });
});
