import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEvent } from '@/test/fixtures';
import { EventCard } from './event-card';

describe('event card', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date('2027-01-10T12:00:00.000Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('disables booking at the moment the event starts, without waiting for a refresh', () => {
    const event = makeEvent({ name: 'Starting Soon', startsAt: '2027-01-10T12:00:05.000Z' });
    render(<EventCard event={event} onBook={() => {}} />);

    expect(screen.getByRole('button', { name: 'Book tickets' })).toBeEnabled();

    act(() => {
      vi.advanceTimersByTime(5_001);
    });

    expect(screen.getByRole('button', { name: 'Booking closed' })).toBeDisabled();
    expect(screen.getByText('Event has started')).toBeInTheDocument();
  });

  it('disables booking for a sold-out event', () => {
    render(<EventCard event={makeEvent({ availableSeats: 0, isSoldOut: true })} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });
});
