import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { FormAlert, FormField } from '@/components/shared/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { CATEGORY_META } from '@/features/events/categories';
import { toApiError } from '@/lib/api/errors';
import { EVENT_CATEGORIES, type CreateEventRequest } from '@/lib/api/types';
import { applyServerFieldErrors } from '@/lib/forms/server-errors';
import { createEventSchema, editEventSchema, type EventFormValues } from '../schemas';

type Mode = 'create' | 'edit';
export type EventFormOutput = Omit<CreateEventRequest, 'availableSeats'> & { availableSeats?: number };
export type ChangedFields = Partial<Record<keyof EventFormValues, boolean>>;

interface EventFormProps {
  mode: Mode;
  defaultValues: EventFormValues;
  submitLabel: string;
  /** Rejects with an ApiError on failure; the form maps it to fields or a form-level message. */
  onSubmit: (values: EventFormOutput, changed: ChangedFields) => Promise<unknown>;
  secondaryAction?: ReactNode;
}

const FIELDS = ['code', 'name', 'venue', 'category', 'startsAt', 'ticketPrice', 'availableSeats'] as const;

function formMessageFor(code: string, message: string): string {
  if (code === 'EVENT_ALREADY_STARTED')
    return 'This event has already started, so it can no longer be edited.';
  if (code === 'EVENT_NOT_FOUND') return 'This event no longer exists. It may have been deleted.';
  return message;
}

export function EventForm({ mode, defaultValues, submitLabel, onSubmit, secondaryAction }: EventFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty, dirtyFields },
  } = useForm<EventFormValues, unknown, EventFormOutput>({
    resolver: zodResolver(mode === 'create' ? createEventSchema : editEventSchema),
    defaultValues,
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values, dirtyFields);
    } catch (caught) {
      const error = toApiError(caught);
      if (error.code === 'EVENT_CODE_TAKEN') {
        setError('code', { type: 'server', message: error.message });
        return;
      }
      const unmatched = applyServerFieldErrors(error, setError, FIELDS);
      if (error.code !== 'VALIDATION_FAILED' || unmatched.length > 0) {
        setFormError(unmatched.length > 0 ? unmatched.join('. ') : formMessageFor(error.code, error.message));
      }
    }
  });

  const blocked = isSubmitting || (mode === 'edit' && !isDirty);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      {formError && <FormAlert>{formError}</FormAlert>}

      <FormSection title="Event details" description="How the event appears to customers.">
        <FormField
          label="Event code"
          error={errors.code?.message}
          hint="Unique reference, e.g. JAZZ-BLR-2027. Stored in capitals."
          required
        >
          {(control) => (
            <Input
              {...control}
              {...register('code')}
              autoComplete="off"
              spellCheck={false}
              maxLength={40}
              className="font-mono uppercase"
            />
          )}
        </FormField>
        <FormField label="Category" error={errors.category?.message} required>
          {(control) => (
            <NativeSelect {...control} {...register('category')}>
              <option value="">Select a category</option>
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_META[category].label}
                </option>
              ))}
            </NativeSelect>
          )}
        </FormField>
        <FormField label="Event name" error={errors.name?.message} required className="sm:col-span-2">
          {(control) => <Input {...control} {...register('name')} maxLength={150} />}
        </FormField>
      </FormSection>

      <FormSection title="Where and when" description="Times are entered in your local time zone.">
        <FormField label="Venue" error={errors.venue?.message} required className="sm:col-span-2">
          {(control) => <Input {...control} {...register('venue')} maxLength={150} />}
        </FormField>
        <FormField label="Date and time" error={errors.startsAt?.message} required>
          {(control) => <Input {...control} {...register('startsAt')} type="datetime-local" />}
        </FormField>
      </FormSection>

      <FormSection
        title="Tickets"
        description={
          mode === 'edit'
            ? 'Price changes apply to new bookings only. Use Add seats to increase availability.'
            : 'Use 0 for a free event.'
        }
      >
        <FormField label="Ticket price (₹)" error={errors.ticketPrice?.message} required>
          {(control) => (
            <Input {...control} {...register('ticketPrice')} inputMode="decimal" autoComplete="off" />
          )}
        </FormField>
        {mode === 'create' && (
          <FormField label="Seats available" error={errors.availableSeats?.message} required>
            {(control) => (
              <Input {...control} {...register('availableSeats')} inputMode="numeric" autoComplete="off" />
            )}
          </FormField>
        )}
      </FormSection>

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
        {secondaryAction}
        <Button type="submit" size="lg" loading={isSubmitting} disabled={blocked}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section role="group" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-heading text-ink">
        {title}
      </h2>
      <p className="mt-0.5 text-sm text-muted">{description}</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}
