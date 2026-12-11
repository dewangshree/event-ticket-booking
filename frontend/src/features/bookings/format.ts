/** Short, human-friendly booking reference derived from the booking id. */
export const bookingReference = (id: string) => id.replace(/-/g, '').slice(0, 8).toUpperCase();
