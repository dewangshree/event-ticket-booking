import type { EventCategory } from '@/lib/api/types';
import comedyArt from '@/assets/event-art/comedy.svg';
import concertArt from '@/assets/event-art/concert.svg';
import conferenceArt from '@/assets/event-art/conference.svg';
import otherArt from '@/assets/event-art/other.svg';
import sportsArt from '@/assets/event-art/sports.svg';
import theatreArt from '@/assets/event-art/theatre.svg';

interface CategoryMeta {
  label: string;
  /** Original artwork (VenuePass-made SVG, no third-party assets), bundled locally. */
  art: string;
}

export const CATEGORY_META: Record<EventCategory, CategoryMeta> = {
  CONCERT: { label: 'Concert', art: concertArt },
  CONFERENCE: { label: 'Conference', art: conferenceArt },
  SPORTS: { label: 'Sports', art: sportsArt },
  THEATRE: { label: 'Theatre', art: theatreArt },
  COMEDY: { label: 'Comedy', art: comedyArt },
  OTHER: { label: 'Other', art: otherArt },
};

export const categoryLabel = (category: EventCategory) => CATEGORY_META[category].label;
