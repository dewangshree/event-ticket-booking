import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { FormAlert, FormField } from '@/components/shared/form-field';
import { PasswordInput } from '@/components/shared/password-input';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDocumentTitle } from '@/hooks/use-document-title';
import type { ApiError } from '@/lib/api/errors';
import { useAuthStore } from '@/stores/auth-store';
import { AuthLayout } from '../components/auth-layout';
import { useLogin } from '../hooks';
import { loginSchema, type LoginValues } from '../schemas';

function loginErrorMessage(error: ApiError): string {
  if (error.code === 'TOO_MANY_REQUESTS')
    return 'Too many sign-in attempts. Please wait a minute and try again.';
  return error.message;
}

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const location = useLocation();
  const sessionExpired = useAuthStore((s) => s.lastSignOutReason === 'expired');
  const loginMutation = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => loginMutation.mutate(values));

  return (
    <AuthLayout
      title="Sign in"
      description="Welcome back. Sign in to browse events and manage your bookings."
      footer={
        <>
          New to VenuePass?{' '}
          <Link
            to="/register"
            state={location.state as unknown}
            className="font-medium text-primary-strong underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {sessionExpired && !loginMutation.error && (
          <FormAlert tone="info">Your session has expired. Please sign in again.</FormAlert>
        )}
        {loginMutation.error && <FormAlert>{loginErrorMessage(loginMutation.error)}</FormAlert>}
        <FormField label="Email address" error={errors.email?.message} required>
          {(control) => (
            <Input
              {...control}
              {...register('email')}
              type="email"
              autoComplete="email"
              inputMode="email"
              autoFocus
            />
          )}
        </FormField>
        <FormField label="Password" error={errors.password?.message} required>
          {(control) => (
            <PasswordInput {...control} {...register('password')} autoComplete="current-password" />
          )}
        </FormField>
        <Button type="submit" size="lg" loading={loginMutation.isPending}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
