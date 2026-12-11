import { apiContext, login, register, uniqueSuffix } from './api';

/**
 * Signs in once per role through the API and hands the tokens to the workers through
 * environment variables (never written to disk or logged). Signing in per test would trip the
 * API's auth rate limit (10 requests a minute per IP), which is working as intended.
 */
export default async function globalSetup() {
  const api = await apiContext();
  try {
    const health = await api.get('health');
    if (!health.ok()) throw new Error(`API health check failed: HTTP ${health.status()}`);

    const admin = await login(
      api,
      process.env.E2E_ADMIN_EMAIL ?? 'admin@ticketing.local',
      process.env.E2E_ADMIN_PASSWORD ?? 'Admin@12345',
    );
    if (admin.user.role !== 'ADMIN') throw new Error('E2E admin account does not have the ADMIN role');

    // Two customers, so ownership rules (only the booker may cancel) can be checked.
    const customer = await register(
      api,
      'E2E Customer',
      `e2e-${uniqueSuffix().toLowerCase()}@example.com`,
      'E2eCustomer1',
    );
    const other = await register(
      api,
      'E2E Other',
      `e2e-${uniqueSuffix().toLowerCase()}@example.com`,
      'E2eCustomer1',
    );

    process.env.E2E_ADMIN_TOKEN = admin.accessToken;
    process.env.E2E_CUSTOMER_TOKEN = customer.accessToken;
    process.env.E2E_OTHER_TOKEN = other.accessToken;
  } finally {
    await api.dispose();
  }
}
