import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  EMPTY_FILTERS,
  parseFilters,
  sameFilters,
  validateFilters,
  writeFilters,
  type EventFilters,
  type FilterErrors,
  type FilterField,
} from '../filters';

const DEBOUNCE_MS = 300;

interface DraftState {
  values: EventFilters;
  /** Bumped on every external reset so stale debounced edits can never be written back. */
  generation: number;
}

type DraftAction =
  { type: 'change'; field: FilterField; value: string } | { type: 'reset'; values: EventFilters };

function draftReducer(state: DraftState, action: DraftAction): DraftState {
  switch (action.type) {
    case 'change':
      return { ...state, values: { ...state.values, [action.field]: action.value } };
    case 'reset':
      return { values: action.values, generation: state.generation + 1 };
  }
}

/**
 * Two layers of filter state:
 * - applied filters live in the URL (shareable, back-button friendly) and drive the query;
 * - the draft is what the user is typing. It is debounced, validated, and written to the URL
 *   only when valid, so invalid ranges never reach the API and typing does not fire a request
 *   per keystroke.
 */
export function useFilterDraft() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applied = useMemo(() => parseFilters(searchParams), [searchParams]);
  const [draft, dispatch] = useReducer(draftReducer, { values: applied, generation: 0 });

  // When the URL changes from outside (Clear all, back/forward), adopt it as the new draft.
  // Adjusting state during render avoids an extra effect-driven render pass.
  const search = searchParams.toString();
  const [syncedSearch, setSyncedSearch] = useState(search);
  if (search !== syncedSearch) {
    setSyncedSearch(search);
    if (!sameFilters(applied, draft.values)) dispatch({ type: 'reset', values: applied });
  }

  const debounced = useDebouncedValue(draft, DEBOUNCE_MS);
  const settled = debounced.generation === draft.generation;
  const errors: FilterErrors = useMemo(
    () => (settled ? validateFilters(debounced.values) : {}),
    [settled, debounced],
  );
  const hasErrors = Object.keys(errors).length > 0;

  useEffect(() => {
    if (!settled || hasErrors || sameFilters(debounced.values, applied)) return;
    // A changed filter starts again from the first page.
    setSearchParams(writeFilters({ ...debounced.values, page: 1 }), { replace: true });
  }, [settled, hasErrors, debounced, applied, setSearchParams]);

  const change = useCallback(
    (field: FilterField, value: string) => dispatch({ type: 'change', field, value }),
    [],
  );

  const clearAll = useCallback(() => {
    dispatch({ type: 'reset', values: EMPTY_FILTERS });
    setSearchParams(new URLSearchParams(), { replace: false });
  }, [setSearchParams]);

  const remove = useCallback(
    (field: FilterField) => {
      const next = { ...applied, [field]: '', page: 1 };
      dispatch({ type: 'reset', values: next });
      setSearchParams(writeFilters(next));
    },
    [applied, setSearchParams],
  );

  const goToPage = useCallback(
    (page: number) => setSearchParams(writeFilters({ ...applied, page })),
    [applied, setSearchParams],
  );

  return { applied, draft: draft.values, errors, change, clearAll, remove, goToPage };
}
