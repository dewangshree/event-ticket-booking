/**
 * Seats and bookings change from other browsers (other customers, the admin, or the same
 * account signed in elsewhere). Visible lists re-check the server every 5 s while the tab is in
 * the foreground, and immediately whenever the window regains focus. This is a display aid only:
 * every booking and cancellation is still validated by the server.
 */
export const LIVE_REFRESH_MS = 5_000;

export const liveQueryOptions = {
  refetchInterval: LIVE_REFRESH_MS,
  refetchOnWindowFocus: 'always',
} as const;
