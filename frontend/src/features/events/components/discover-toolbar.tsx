import { Search, SlidersHorizontal } from 'lucide-react';
import { useId, useState, type ComponentProps } from 'react';
import { FormField } from '@/components/shared/form-field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { EVENT_CATEGORIES } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { CATEGORY_META } from '../categories';
import type { EventFilters, FilterErrors, FilterField } from '../filters';
import { useVenueOptions } from '../hooks/use-venue-options';
import { maxPriceOptions, minPriceOptions, type PriceOption } from '../price-options';

interface DiscoverToolbarProps {
  draft: EventFilters;
  errors: FilterErrors;
  onChange: (field: FilterField, value: string) => void;
}

const ADVANCED: FilterField[] = ['venue', 'from', 'to', 'minPrice', 'maxPrice'];

export function DiscoverToolbar({ draft, errors, onChange }: DiscoverToolbarProps) {
  const panelId = useId();
  const advancedCount = ADVANCED.filter((field) => draft[field].trim()).length;
  const hasAdvancedErrors = ADVANCED.some((field) => errors[field]);
  const [open, setOpen] = useState(advancedCount > 0);
  const expanded = open || hasAdvancedErrors;
  const venues = useVenueOptions(draft.venue);

  return (
    <section
      aria-label="Search and filters"
      className="rounded-lg border border-line bg-surface p-3 shadow-card sm:p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          />
          <Input
            type="search"
            aria-label="Search events by name"
            placeholder="Search by event name"
            value={draft.name}
            onChange={(e) => onChange('name', e.target.value)}
            maxLength={150}
            className="h-11 pl-9"
          />
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className={cn(
            'inline-flex h-11 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors',
            expanded
              ? 'border-forest bg-forest text-ivory'
              : 'border-line-strong bg-surface text-ink hover:bg-sunken',
          )}
        >
          <SlidersHorizontal aria-hidden className="size-4" />
          More filters
          {advancedCount > 0 && (
            <span className="rounded-sm bg-amber px-1.5 text-xs font-bold text-forest">{advancedCount}</span>
          )}
        </button>
      </div>

      <div
        role="group"
        aria-label="Category"
        data-scroll-region
        className="mt-3 flex [scrollbar-width:thin] gap-2 overflow-x-auto pb-1"
      >
        <CategoryButton label="All" active={draft.category === ''} onClick={() => onChange('category', '')} />
        {EVENT_CATEGORIES.map((category) => (
          <CategoryButton
            key={category}
            label={CATEGORY_META[category].label}
            active={draft.category === category}
            onClick={() => onChange('category', draft.category === category ? '' : category)}
          />
        ))}
      </div>

      <div id={panelId} hidden={!expanded} className="mt-4 border-t border-line pt-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <FormField label="Venue" error={errors.venue} className="lg:col-span-1">
            {(control) => (
              <NativeSelect
                {...control}
                value={draft.venue}
                onChange={(e) => onChange('venue', e.target.value)}
              >
                <option value="">Any venue</option>
                {venues.map((venue) => (
                  <option key={venue} value={venue}>
                    {venue}
                  </option>
                ))}
              </NativeSelect>
            )}
          </FormField>
          <FormField label="From date" error={errors.from}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={draft.from}
                onChange={(e) => onChange('from', e.target.value)}
              />
            )}
          </FormField>
          <FormField label="To date" error={errors.to}>
            {(control) => (
              <Input
                {...control}
                type="date"
                value={draft.to}
                min={draft.from || undefined}
                onChange={(e) => onChange('to', e.target.value)}
              />
            )}
          </FormField>
          <FormField label="Min price" error={errors.minPrice}>
            {(control) => (
              <PriceSelect
                {...control}
                value={draft.minPrice}
                options={minPriceOptions(draft.minPrice, draft.maxPrice)}
                onChange={(value) => onChange('minPrice', value)}
              />
            )}
          </FormField>
          <FormField label="Max price" error={errors.maxPrice}>
            {(control) => (
              <PriceSelect
                {...control}
                value={draft.maxPrice}
                options={maxPriceOptions(draft.minPrice, draft.maxPrice)}
                onChange={(value) => onChange('maxPrice', value)}
              />
            )}
          </FormField>
        </div>
      </div>
    </section>
  );
}

interface PriceSelectProps extends Omit<ComponentProps<'select'>, 'onChange' | 'value'> {
  value: string;
  options: PriceOption[];
  onChange: (value: string) => void;
}

function PriceSelect({ value, options, onChange, ...control }: PriceSelectProps) {
  return (
    <NativeSelect {...control} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </NativeSelect>
  );
}

function CategoryButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-9 shrink-0 rounded-md border px-3.5 text-sm font-medium transition-colors',
        active
          ? 'border-primary bg-primary-soft text-primary-strong'
          : 'border-transparent text-muted hover:border-line hover:bg-sunken hover:text-ink',
      )}
    >
      {label}
    </button>
  );
}
