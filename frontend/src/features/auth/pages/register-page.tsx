import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { FormAlert, FormField } from '@/components/shared/form-field';
import { PasswordInput } from '@/components/shared/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { applyServerFieldErrors } from '@/lib/forms/server-errors';
import { PASSWORD_MIN } from '@/lib/validation/common';
import { AuthLayout } from '../components/auth-layout';
import { useRegister } from '../hooks';
import { registerSchema, type RegisterValues } from '../schemas';

export default function RegisterPage() {
  useDocumentTitle('Create account');
  const location = useLocation();
  const registerMutation = useRegister();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(({ name, email, password }) => {
    // confirmPassword is a client-only check and is never sent. There is no role field:
    // the backend always creates customers from public sign-up.
    registerMutation.mutate(
      { name, email, password },
      {
        onError: (error) => {
          if (error.code === 'EMAIL_ALREADY_REGISTERED') {
            setError('email', {
              type: 'server',
              message: 'This email is already registered. Try signing in instead.',
            });
            return;
          }
          applyServerFieldErrors(error, setError, ['name', 'email', 'password']);
        },
      },
    );
  });

  const formError =
    registerMutation.error &&
    registerMutation.error.code !== 'EMAIL_ALREADY_REGISTERED' &&
    registerMutation.error.code !== 'VALIDATION_FAILED'
      ? registerMutation.error.code === 'TOO_MANY_REQUESTS'
        ? 'Too many attempts. Please wait a minute and try again.'
        : registerMutation.error.message
      : null;

  return (
    <AuthLayout
      title="Create your account"
      description="It takes a minute. You can start booking straight after."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            state={location.state as unknown}
            className="font-medium text-primary-strong underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {formError && <FormAlert>{formError}</FormAlert>}
        <FormField label="Full name" error={errors.name?.message} required>
          {(control) => (
            <Input {...control} {...register('name')} autoComplete="name" autoFocus maxLength={100} />
          )}
        </FormField>
        <FormField label="Email address" error={errors.email?.message} required>
          {(control) => (
            <Input {...control} {...register('email')} type="email" autoComplete="email" inputMode="email" />
          )}
        </FormField>
        <FormField
          label="Password"
          error={errors.password?.message}
          hint={`At least ${PASSWORD_MIN} characters, with a letter and a number.`}
          required
        >
          {(control) => <PasswordInput {...control} {...register('password')} autoComplete="new-password" />}
        </FormField>
        <FormField label="Confirm password" error={errors.confirmPassword?.message} required>
          {(control) => (
            <PasswordInput {...control} {...register('confirmPassword')} autoComplete="new-password" />
          )}
        </FormField>
        <Button type="submit" size="lg" loading={registerMutation.isPending}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
