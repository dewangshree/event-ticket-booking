import { Injectable } from '@nestjs/common';

/**
 * Source of "now" for time-based business rules (upcoming events, booking cut-off,
 * cancellation window). Injecting it keeps those rules deterministic in tests.
 */
export abstract class Clock {
  abstract now(): Date;
}

@Injectable()
export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
