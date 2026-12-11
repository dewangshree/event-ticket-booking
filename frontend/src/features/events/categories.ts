import type { Event, EventCategory } from '@/lib/api/types';
import comedy1 from '@/assets/event-photos/comedy-1.webp';
import comedy2 from '@/assets/event-photos/comedy-2.webp';
import concert1 from '@/assets/event-photos/concert-1.webp';
import concert2 from '@/assets/event-photos/concert-2.webp';
import concert3 from '@/assets/event-photos/concert-3.webp';
import conference1 from '@/assets/event-photos/conference-1.webp';
import conference2 from '@/assets/event-photos/conference-2.webp';
import conference3 from '@/assets/event-photos/conference-3.webp';
import other1 from '@/assets/event-photos/other-1.webp';
import other2 from '@/assets/event-photos/other-2.webp';
import other3 from '@/assets/event-photos/other-3.webp';
import sports1 from '@/assets/event-photos/sports-1.webp';
import sports2 from '@/assets/event-photos/sports-2.webp';
import sports3 from '@/assets/event-photos/sports-3.webp';
import theatre1 from '@/assets/event-photos/theatre-1.webp';
import theatre2 from '@/assets/event-photos/theatre-2.webp';
import theatre3 from '@/assets/event-photos/theatre-3.webp';

interface CategoryMeta {
  label: string;
  /**
   * CC0 photographs, bundled locally (the CSP allows images from this origin only); see
   * src/assets/event-photos/CREDITS.md. The API has no image field, so photos are per category.
   */
  photos: readonly string[];
}

export const CATEGORY_META: Record<EventCategory, CategoryMeta> = {
  CONCERT: { label: 'Concert', photos: [concert1, concert2, concert3] },
  CONFERENCE: { label: 'Conference', photos: [conference1, conference2, conference3] },
  SPORTS: { label: 'Sports', photos: [sports1, sports2, sports3] },
  THEATRE: { label: 'Theatre', photos: [theatre1, theatre2, theatre3] },
  COMEDY: { label: 'Comedy', photos: [comedy1, comedy2] },
  OTHER: { label: 'Other', photos: [other1, other2, other3] },
};

export const categoryLabel = (category: EventCategory) => CATEGORY_META[category].label;

/** FNV-1a: a tiny, well-spread string hash, so neighbouring ids land on different photos. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The photo for an event: always the same one for the same event, varied across a category. */
export function eventPhoto(event: Pick<Event, 'id' | 'category'>): string {
  const { photos } = CATEGORY_META[event.category];
  return photos[hash(event.id) % photos.length] ?? photos[0] ?? '';
}
