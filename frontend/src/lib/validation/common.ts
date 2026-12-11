import { z } from '@/lib/validation/zod';

/** Shared field rules. Limits mirror the backend DTOs so the UI never rejects a valid request. */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt's input limit, enforced by the backend

export const requiredText = (message: string, max: number, maxMessage = `Use ${max} characters or fewer`) =>
  z.string().trim().min(1, { error: message }).max(max, { error: maxMessage });

export const emailField = z
  .string()
  .trim()
  .min(1, { error: 'Enter your email address' })
  .max(254, { error: 'Use 254 characters or fewer' })
  .pipe(z.email({ error: 'Enter a valid email address' }));
