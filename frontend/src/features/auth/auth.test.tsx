import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { admin, apiError, customer, fakeToken, page } from '@/test/fixtures';
import { renderApp } from '@/test/render';
import { http, HttpResponse, server } from '@/test/server';
import { SESSION_STORAGE_KEY } from '@/stores/auth-store';

function respondToLogin(user = customer) {
  let body: unknown;
  server.use(
    http.post('*/api/auth/login', async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ accessToken: fakeToken(), user });
    }),
  );
  return () => body;
}

describe('login', () => {
  it('validates required fields and email format before calling the API', async () => {
    const { user } = renderApp('/login');

    await user.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email address')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toHaveAttribute('aria-invalid', 'true');

    await user.type(screen.getByLabelText(/email address/i), 'asha@');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
  });

  it('toggles password visibility', async () => {
    const { user } = renderApp('/login');
    const password = await screen.findByLabelText(/^password/i);
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
  });

  it('shows the backend message for wrong credentials and keeps the user on the form', async () => {
    server.use(
      http.post('*/api/auth/login', () =>
        HttpResponse.json(apiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password'), { status: 401 }),
      ),
    );
    const { user, router } = renderApp('/login');

    await user.type(await screen.findByLabelText(/email address/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'wrong-pass1');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(router.state.location.pathname).toBe('/login');
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('explains rate limiting', async () => {
    server.use(
      http.post('*/api/auth/login', () =>
        HttpResponse.json(apiError(429, 'TOO_MANY_REQUESTS', 'Too many requests'), { status: 429 }),
      ),
    );
    const { user } = renderApp('/login');
    await user.type(await screen.findByLabelText(/email address/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/too many sign-in attempts/i);
  });

  it('signs a customer in and opens event discovery', async () => {
    const sentBody = respondToLogin(customer);
    const { user, router } = renderApp('/login');

    await user.type(await screen.findByLabelText(/email address/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Upcoming events' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(sentBody()).toEqual({ email: 'asha@example.com', password: 'Secret123' });
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
  });

  it('sends an admin to event management', async () => {
    respondToLogin(admin);
    const { user, router } = renderApp('/login');

    await user.type(await screen.findByLabelText(/email address/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Admin12345');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Event management' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/events');
  });

  it('returns to the page that was originally requested', async () => {
    respondToLogin(customer);
    const { user, router } = renderApp('/bookings');

    await user.type(await screen.findByLabelText(/email address/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'My bookings' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/bookings');
  });
});

describe('registration', () => {
  it('enforces the backend password rules and matching confirmation', async () => {
    const { user } = renderApp('/register');

    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Enter your name')).toBeInTheDocument();
    expect(screen.getByText('Enter your email address')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^password/i), 'short');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Use at least 8 characters')).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/^password/i));
    await user.type(screen.getByLabelText(/^password/i), 'onlyletters');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Include at least one number')).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/^password/i));
    await user.type(screen.getByLabelText(/^password/i), 'Secret123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Secret124');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
  });

  it('rejects a whitespace-only name', async () => {
    const { user } = renderApp('/register');
    await user.type(await screen.findByLabelText(/full name/i), '   ');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Enter your name')).toBeInTheDocument();
  });

  it('shows a duplicate email next to the email field', async () => {
    server.use(
      http.post('*/api/auth/register', () =>
        HttpResponse.json(apiError(409, 'EMAIL_ALREADY_REGISTERED', 'Email is already registered'), {
          status: 409,
        }),
      ),
    );
    const { user } = renderApp('/register');
    await user.type(await screen.findByLabelText(/full name/i), 'Asha Verma');
    await user.type(screen.getByLabelText(/email address/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText(/already registered/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('registers with name, email and password only (never a role) and signs the user in', async () => {
    let body: unknown;
    server.use(
      http.post('*/api/auth/register', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ accessToken: fakeToken(), user: customer }, { status: 201 });
      }),
    );
    const { user, router } = renderApp('/register');
    await user.type(await screen.findByLabelText(/full name/i), '  Asha Verma ');
    await user.type(screen.getByLabelText(/email address/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Upcoming events' })).toBeInTheDocument();
    expect(body).toEqual({ name: 'Asha Verma', email: 'asha@example.com', password: 'Secret123' });
    expect(router.state.location.pathname).toBe('/');
  });
});

describe('route protection and session', () => {
  it('sends anonymous visitors to the login page', async () => {
    const { router } = renderApp('/');
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('restores a stored session through /auth/me after a page refresh', async () => {
    renderApp('/', { as: customer });
    expect(await screen.findByRole('heading', { level: 1, name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /account menu/i })).toHaveTextContent('Asha Verma');
  });

  it('shows customers only customer navigation', async () => {
    renderApp('/', { as: customer });
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Discover' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'My bookings' })).toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Manage events' })).not.toBeInTheDocument();
  });

  it('shows admins the event management navigation', async () => {
    renderApp('/admin/events', { as: admin });
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Manage events' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'New event' })).toBeInTheDocument();
  });

  it('refuses admin pages to customers', async () => {
    renderApp('/admin/events', { as: customer });
    expect(await screen.findByRole('heading', { name: /admin access required/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Event management' })).not.toBeInTheDocument();
  });

  it('ends an expired session and explains why on the login page', async () => {
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json(customer)),
      http.get('*/api/events', () =>
        HttpResponse.json(apiError(401, 'UNAUTHENTICATED', 'Token expired'), { status: 401 }),
      ),
    );
    sessionStorage.setItem(SESSION_STORAGE_KEY, fakeToken());
    const { router } = renderApp('/');

    expect(await screen.findByText(/your session has expired/i)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('logs out, clears the session and returns to login', async () => {
    server.use(http.get('*/api/events', () => HttpResponse.json(page([]))));
    const { user, router } = renderApp('/', { as: customer });

    await user.click(await screen.findByRole('button', { name: /account menu/i }));
    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('shows a not-found page for unknown routes', async () => {
    renderApp('/no-such-page', { as: customer });
    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});

describe('account menu', () => {
  it('names the menu with the visible user name, then signs out from it (WCAG 2.5.3 label in name)', async () => {
    const { user, router } = renderApp('/', { as: customer });

    const trigger = await screen.findByRole('button', { name: 'Asha Verma, account menu' });
    await user.click(trigger);
    await user.click(await screen.findByRole('menuitem', { name: 'Log out' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('does not repeat "My bookings", which is already a main tab', async () => {
    const { user } = renderApp('/', { as: customer });

    await user.click(await screen.findByRole('button', { name: /account menu/i }));

    const menu = await screen.findByRole('menu');
    expect(within(menu).getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument();
    expect(within(menu).queryByRole('menuitem', { name: 'My bookings' })).not.toBeInTheDocument();
  });
});
