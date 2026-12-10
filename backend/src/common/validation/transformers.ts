import { Transform } from 'class-transformer';

/** Trims surrounding whitespace from string input; leaves other types untouched for validation. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

/** Canonical email form: trimmed and lower-cased, so uniqueness is case-insensitive. */
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
