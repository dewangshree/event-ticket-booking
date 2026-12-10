import { closedEventReason } from './event-availability';

describe('closedEventReason', () => {
  const now = new Date('2027-01-01T12:00:00.000Z');
  const future = new Date('2027-01-02T12:00:00.000Z');

  it('reports a missing event as not found', () => {
    expect(closedEventReason(null, now)?.getStatus()).toBe(404);
  });

  it('reports a deleted event as not found', () => {
    expect(closedEventReason({ deletedAt: now, startsAt: future }, now)?.getStatus()).toBe(404);
  });

  it('reports an event starting exactly now as already started', () => {
    expect(closedEventReason({ deletedAt: null, startsAt: now }, now)?.getResponse()).toMatchObject(
      { code: 'EVENT_ALREADY_STARTED' },
    );
  });

  it('returns null for a live upcoming event', () => {
    expect(closedEventReason({ deletedAt: null, startsAt: future }, now)).toBeNull();
  });
});
