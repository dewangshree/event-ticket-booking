/**
 * Development seed data. Idempotent: running it again never duplicates rows and never
 * overwrites data changed through the API (users/events are matched by email/code).
 *
 * Accounts use DEVELOPMENT-ONLY passwords from the environment (see .env.example).
 * The script refuses to run when NODE_ENV=production.
 */
import 'dotenv/config';
import { BookingStatus, EventCategory, Prisma, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();
const DAY_MS = 24 * 60 * 60 * 1000;

/** A date `days` from now at the given local hour (UTC), so events start at sensible times. */
function inDays(days: number, hourUtc = 14): Date {
  const date = new Date(Date.now() + days * DAY_MS);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

interface SeedEvent {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  ticketPrice: string;
  availableSeats: number;
}

const events: SeedEvent[] = [
  {
    code: 'ARIJIT-MUM-LIVE',
    name: 'Arijit Singh Live in Concert',
    venue: 'NSCI Dome, Mumbai',
    category: EventCategory.CONCERT,
    startsAt: inDays(14),
    ticketPrice: '2499.00',
    availableSeats: 250,
  },
  {
    code: 'SUNBURN-GOA',
    name: 'Sunburn Festival – Opening Night',
    venue: 'Vagator Beach, Goa',
    category: EventCategory.CONCERT,
    startsAt: inDays(30),
    ticketPrice: '3999.00',
    availableSeats: 500,
  },
  {
    code: 'REACT-CONF-BLR',
    name: 'React India Conference',
    venue: 'Bangalore International Exhibition Centre',
    category: EventCategory.CONFERENCE,
    startsAt: inDays(21, 4),
    ticketPrice: '1500.00',
    availableSeats: 300,
  },
  {
    code: 'DEVFEST-AMD',
    name: 'DevFest Ahmedabad',
    venue: 'Ahmedabad Management Association',
    category: EventCategory.CONFERENCE,
    startsAt: inDays(9, 4),
    ticketPrice: '0.00',
    availableSeats: 120,
  },
  {
    code: 'IPL-MI-CSK',
    name: 'Mumbai Indians vs Chennai Super Kings',
    venue: 'Wankhede Stadium, Mumbai',
    category: EventCategory.SPORTS,
    startsAt: inDays(45),
    ticketPrice: '1800.00',
    availableSeats: 0, // sold-out scenario
  },
  {
    code: 'ISL-KBFC-BFC',
    name: 'Kerala Blasters vs Bengaluru FC',
    venue: 'Jawaharlal Nehru Stadium, Kochi',
    category: EventCategory.SPORTS,
    startsAt: inDays(18),
    ticketPrice: '650.00',
    availableSeats: 4, // almost sold out
  },
  {
    code: 'MUGHAL-E-AZAM',
    name: 'Mughal-E-Azam: The Musical',
    venue: 'NCPA Grand Theatre, Mumbai',
    category: EventCategory.THEATRE,
    startsAt: inDays(25),
    ticketPrice: '1200.50',
    availableSeats: 150,
  },
  {
    code: 'ZAKIR-STANDUP',
    name: 'Zakir Khan – Papa Yaar Tour',
    venue: 'Siri Fort Auditorium, Delhi',
    category: EventCategory.COMEDY,
    startsAt: inDays(12),
    ticketPrice: '999.00',
    availableSeats: 80,
  },
  {
    code: 'JAIPUR-LITFEST',
    name: 'Jaipur Literature Festival Pass',
    venue: 'Hotel Clarks Amer, Jaipur',
    category: EventCategory.OTHER,
    startsAt: inDays(60, 4),
    ticketPrice: '300.00',
    availableSeats: 1000,
  },
  {
    code: 'PAST-JAZZ-NIGHT',
    name: 'Jazz by the Bay (past event)',
    venue: 'Blue Frog, Mumbai',
    category: EventCategory.CONCERT,
    startsAt: inDays(-10),
    ticketPrice: '750.00',
    availableSeats: 40, // past-event scenario: visible in booking history only
  },
];

function requireDevelopment(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed development data when NODE_ENV=production');
  }
}

async function upsertUser(name: string, email: string, password: string, role: Role) {
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, role, passwordHash: await bcrypt.hash(password, 10) },
  });
}

/** Creates a confirmed booking once, deducting seats in the same transaction. */
async function ensureBooking(userId: string, eventCode: string, tickets: number): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUniqueOrThrow({ where: { code: eventCode } });
    const existing = await tx.booking.findFirst({ where: { userId, eventId: event.id } });
    if (existing) return;
    await tx.event.update({
      where: { id: event.id },
      data: { availableSeats: { decrement: tickets } },
    });
    await tx.booking.create({
      data: {
        userId,
        eventId: event.id,
        tickets,
        unitPrice: event.ticketPrice,
        totalPrice: event.ticketPrice.mul(tickets),
        status: BookingStatus.CONFIRMED,
        bookedAt: new Date(Math.min(Date.now(), event.startsAt.getTime() - DAY_MS)),
      },
    });
  });
}

async function main(): Promise<void> {
  requireDevelopment();
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@ticketing.local').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD ?? 'Customer@12345';

  await upsertUser('Site Admin', adminEmail, adminPassword, Role.ADMIN);
  const asha = await upsertUser(
    'Asha Verma',
    'asha@ticketing.local',
    customerPassword,
    Role.CUSTOMER,
  );
  await upsertUser('Ravi Patel', 'ravi@ticketing.local', customerPassword, Role.CUSTOMER);

  for (const event of events) {
    await prisma.event.upsert({
      where: { code: event.code },
      update: {},
      create: { ...event, ticketPrice: new Prisma.Decimal(event.ticketPrice) },
    });
  }

  await ensureBooking(asha.id, 'ARIJIT-MUM-LIVE', 2);
  await ensureBooking(asha.id, 'PAST-JAZZ-NIGHT', 1);

  console.log(
    `Seeded ${events.length} events. Admin: ${adminEmail}; customers: asha@ticketing.local, ravi@ticketing.local (dev passwords from .env)`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
