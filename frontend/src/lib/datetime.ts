/**
 * The API speaks ISO-8601 UTC; people read and type local time. These helpers are the only
 * place that converts between the two.
 */

const dateTimeFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });
const monthFormat = new Intl.DateTimeFormat('en-IN', { month: 'short' });
const weekdayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short' });

const pad = (value: number) => String(value).padStart(2, '0');

/** `<input type="datetime-local">` value ("2027-02-14T19:30") -> ISO-8601 UTC, or null if invalid. */
export function fromLocalInputValue(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(value); // a date-time without offset is parsed as local time
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** ISO-8601 -> `<input type="datetime-local">` value in the viewer's local time. */
export function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `<input type="date">` value ("2027-02-14") -> ISO instant at the start or end of that local day. */
export function fromLocalDateValue(value: string, edge: 'start' | 'end'): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** True once the event's start instant has been reached. */
export function hasStarted(startsAt: string, now: Date = new Date()): boolean {
  return new Date(startsAt).getTime() <= now.getTime();
}

export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
export const formatTime = (iso: string) => timeFormat.format(new Date(iso));

/** Parts for the calendar-style date block on event cards. */
export function dateParts(iso: string) {
  const d = new Date(iso);
  return {
    day: String(d.getDate()),
    month: monthFormat.format(d).toUpperCase(),
    weekday: weekdayFormat.format(d),
    time: timeFormat.format(d),
  };
}
