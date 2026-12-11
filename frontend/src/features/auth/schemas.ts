import { z } from '@/lib/validation/zod';
import { emailField, PASSWORD_MAX, PASSWORD_MIN, requiredText } from '@/lib/validation/common';

export const loginSchema = z.object({
  email: emailField,
  // Passwords are never trimmed: spaces are significant.
  password: z
    .string()
    .min(1, { error: 'Enter your password' })
    .max(PASSWORD_MAX, { error: `Use ${PASSWORD_MAX} characters or fewer` }),
});
export type LoginValues = z.infer<typeof loginSchema>;

const newPassword = z
  .string()
  .min(PASSWORD_MIN, { error: `Use at least ${PASSWORD_MIN} characters` })
  .max(PASSWORD_MAX, { error: `Use ${PASSWORD_MAX} characters or fewer` })
  .regex(/[A-Za-z]/, { error: 'Include at least one letter' })
  .regex(/\d/, { error: 'Include at least one number' });

const passwordPair = z.object({
  password: newPassword,
  confirmPassword: z.string().min(1, { error: 'Confirm your password' }),
});

export const registerSchema = z
  .object({ name: requiredText('Enter your name', 100), email: emailField })
  .extend(passwordPair.shape)
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match',
    // Check the pair as soon as both passwords are individually valid, even if other fields are not.
    when: (payload) => passwordPair.safeParse(payload.value).success,
  });
export type RegisterValues = z.infer<typeof registerSchema>;
