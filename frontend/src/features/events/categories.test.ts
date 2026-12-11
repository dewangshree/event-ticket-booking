import { describe, expect, it } from 'vitest';
import { EVENT_CATEGORIES } from '@/lib/api/types';
import { CATEGORY_META, eventPhoto } from './categories';

describe('event photos', () => {
  it('gives every category at least two bundled photos', () => {
    for (const category of EVENT_CATEGORIES) {
      expect(CATEGORY_META[category].photos.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('always picks the same photo for the same event, from its own category', () => {
    const event = { id: '7f1c2a9e-4b1d-4c55-9a3e-2f6b8d0c1e42', category: 'SPORTS' as const };
    expect(eventPhoto(event)).toBe(eventPhoto({ ...event }));
    expect(CATEGORY_META.SPORTS.photos).toContain(eventPhoto(event));
  });

  it('spreads events of one category across its photos, so a grid does not repeat one image', () => {
    const ids = Array.from(
      { length: 30 },
      (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    );
    const used = new Set(ids.map((id) => eventPhoto({ id, category: 'CONCERT' })));
    expect(used.size).toBe(CATEGORY_META.CONCERT.photos.length);
  });
});
