import { useEffect } from 'react';

/** Sets a meaningful tab title per page, which also helps screen-reader users after navigation. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} · VenuePass` : 'VenuePass';
    return () => {
      document.title = previous;
    };
  }, [title]);
}
