import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth-store';
import { login, register } from './api';

/** On success the session is stored; GuestOnly then routes the user to their destination. */
export function useLogin() {
  const signIn = useAuthStore((s) => s.signIn);
  return useMutation({ mutationFn: login, onSuccess: signIn });
}

export function useRegister() {
  const signIn = useAuthStore((s) => s.signIn);
  return useMutation({ mutationFn: register, onSuccess: signIn });
}
