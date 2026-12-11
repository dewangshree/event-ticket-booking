import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

// Deterministic local time for date conversion tests (UTC+05:30, no daylight saving).
process.env.TZ = 'Asia/Kolkata';
