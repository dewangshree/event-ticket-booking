import axios from 'axios';
import { useAuthStore } from '@/stores/auth-store';
import { toApiError } from './errors';

/**
 * The only Axios instance. Feature API modules use it; components never call Axios directly.
 * Same-origin `/api` by default: Nginx serves the SPA and proxies the API, so there is no CORS
 * and no host baked into the bundle.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 15_000,
  headers: { Accept: 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error);
    // A 401 on an authenticated request means the token expired or the user no longer exists.
    // Login failures (no token attached) are left to the form that made them.
    const sentToken = axios.isAxiosError(error) && Boolean(error.config?.headers.Authorization);
    if (apiError.status === 401 && sentToken) {
      useAuthStore.getState().signOut('expired');
    }
    return Promise.reject(apiError);
  },
);
