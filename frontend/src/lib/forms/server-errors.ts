import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ApiError } from '@/lib/api/errors';

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Maps backend VALIDATION_FAILED details ("ticketPrice must not be greater than 1000000") onto
 * the form fields they name. Returns the details that matched no field, for a form-level message.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  error: ApiError,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string[] {
  if (error.code !== 'VALIDATION_FAILED') return [];
  const unmatched: string[] = [];
  for (const detail of error.details) {
    const field = fields.find((name) => detail.startsWith(`${name} `));
    if (field) setError(field, { type: 'server', message: capitalise(detail) });
    else unmatched.push(detail);
  }
  return unmatched;
}
