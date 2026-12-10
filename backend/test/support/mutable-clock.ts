import { Clock } from '../../src/common/time/clock';

/** Real time by default; tests can pin "now" to an exact instant to probe boundaries. */
export class MutableClock extends Clock {
  private pinned: Date | null = null;

  now(): Date {
    return this.pinned ? new Date(this.pinned) : new Date();
  }

  set(instant: Date): void {
    this.pinned = instant;
  }

  reset(): void {
    this.pinned = null;
  }
}
