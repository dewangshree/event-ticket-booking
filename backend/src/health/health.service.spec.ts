import { PrismaService } from '../database/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('reports a degraded status when the database cannot be reached', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('connection refused')),
    } as unknown as PrismaService;

    const report = await new HealthService(prisma).check();

    expect(report).toMatchObject({ status: 'degraded', database: 'down' });
  });
});
