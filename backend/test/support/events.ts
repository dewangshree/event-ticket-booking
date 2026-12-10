import { Event, EventCategory, Prisma } from '@prisma/client';
import { TestContext } from './test-app';

const DAY_MS = 24 * 60 * 60 * 1000;
export const daysFromNow = (days: number): Date => new Date(Date.now() + days * DAY_MS);

let sequence = 0;

export interface EventFixture {
  code?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startsAt?: Date;
  ticketPrice?: string;
  availableSeats?: number;
  deletedAt?: Date | null;
}

/** Inserts an event directly, bypassing API validation (e.g. to create past events). */
export function createEvent(ctx: TestContext, fixture: EventFixture = {}): Promise<Event> {
  sequence += 1;
  return ctx.prisma.event.create({
    data: {
      code: fixture.code ?? `EVT-${sequence}-${Date.now()}`,
      name: fixture.name ?? `Event ${sequence}`,
      venue: fixture.venue ?? 'Main Arena',
      category: fixture.category ?? EventCategory.CONCERT,
      startsAt: fixture.startsAt ?? daysFromNow(30),
      ticketPrice: new Prisma.Decimal(fixture.ticketPrice ?? '50.00'),
      availableSeats: fixture.availableSeats ?? 100,
      deletedAt: fixture.deletedAt ?? null,
    },
  });
}

/** A valid creation payload for POST /api/events. */
export function eventPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  sequence += 1;
  return {
    code: `NEW-${sequence}`,
    name: 'Arijit Singh Live',
    venue: 'NSCI Dome, Mumbai',
    category: 'CONCERT',
    startsAt: daysFromNow(45).toISOString(),
    ticketPrice: 1499.5,
    availableSeats: 500,
    ...overrides,
  };
}
