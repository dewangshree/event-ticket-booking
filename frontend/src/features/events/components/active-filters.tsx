import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/datetime';
import { formatAmount } from '@/lib/money';
import { fromLocalDateValue } from '@/lib/datetime';
import { categoryLabel } from '../categories';
import { FILTER_FIELDS, type EventFilters, type FilterField } from '../filters';

function chipLabel(field: FilterField, filters: EventFilters): string {
  const value = filters[field].trim();
  switch (field) {
    case 'name':
      return `“${value}”`;
    case 'venue':
      return `Venue: ${value}`;
    case 'category':
      return filters.category ? categoryLabel(filters.category) : value;
    case 'from':
      return `From ${formatDate(fromLocalDateValue(value, 'start') ?? value)}`;
    case 'to':
      return `Until ${formatDate(fromLocalDateValue(value, 'start') ?? value)}`;
    case 'minPrice':
      return `From ${formatAmount(value)}`;
    case 'maxPrice':
      return `Up to ${formatAmount(value)}`;
  }
}

interface ActiveFiltersProps {
  filters: EventFilters;
  onRemove: (field: FilterField) => void;
  onClearAll: () => void;
}

export function ActiveFilters({ filters, onRemove, onClearAll }: ActiveFiltersProps) {
  const active = FILTER_FIELDS.filter((field) => filters[field].trim());
  if (active.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ul aria-label="Active filters" className="flex flex-wrap gap-2">
        {active.map((field) => {
          const label = chipLabel(field, filters);
          return (
            <li key={field}>
              <span className="inline-flex h-8 items-center gap-1 rounded-md border border-line bg-surface pr-1 pl-3 text-sm text-ink">
                <span>{label}</span>
                <button
                  type="button"
                  onClick={() => onRemove(field)}
                  aria-label={`Remove filter ${label}`}
                  className="inline-flex size-6 items-center justify-center rounded-sm text-muted hover:bg-sunken hover:text-ink"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              </span>
            </li>
          );
        })}
      </ul>
      <Button variant="link" size="sm" onClick={onClearAll}>
        Clear all
      </Button>
    </div>
  );
}
