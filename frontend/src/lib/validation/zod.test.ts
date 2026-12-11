import { describe, expect, it } from 'vitest';
import { z } from './zod';

describe('configured zod', () => {
  it('runs without the eval-based JIT, so the strict CSP (no unsafe-eval) is never probed', () => {
    expect(z.config().jitless).toBe(true);
  });

  it('still validates objects', () => {
    const schema = z.object({ name: z.string().min(1) });
    expect(schema.safeParse({ name: 'VenuePass' }).success).toBe(true);
    expect(schema.safeParse({ name: '' }).success).toBe(false);
  });
});
