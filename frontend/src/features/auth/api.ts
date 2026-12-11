import { apiClient } from '@/lib/api/client';
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '@/lib/api/types';

export async function login(body: LoginRequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', body);
  return data;
}

export async function register(body: RegisterRequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/register', body);
  return data;
}

export async function getCurrentUser(signal?: AbortSignal): Promise<User> {
  const { data } = await apiClient.get<User>('/auth/me', { signal });
  return data;
}
