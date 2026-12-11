// End-to-end smoke test of the running stack, through the Nginx entry point.
//
//   node infrastructure/smoke-test.mjs [baseUrl]      (default http://localhost:8088)
//
// Needs the development seed (admin account) to be loaded. Uses only built-in fetch.
// Creates its own uniquely named customer and event, so it can run repeatedly.

const baseUrl = (process.argv[2] ?? process.env.SMOKE_BASE_URL ?? 'http://localhost:8088').replace(/\/$/, '');
const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@ticketing.local';
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345';
const run = Date.now().toString(36).toUpperCase();

let failures = 0;
const check = (name, condition, detail = '') => {
  if (condition) console.log(`  PASS  ${name}`);
  else {
    failures += 1;
    console.log(`  FAIL  ${name} ${detail}`);
  }
};

async function call(method, path, { token, body, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return { status: response.status, headers: response.headers, json, text };
}

const expectStatus = (name, response, status) =>
  check(`${name} -> ${status}`, response.status === status, `(got ${response.status}: ${response.text.slice(0, 160)})`);

console.log(`Smoke testing ${baseUrl}`);

// Infrastructure
const health = await call('GET', '/api/health');
expectStatus('GET /api/health', health, 200);
check('health reports database up', health.json?.database === 'up');
check('responses carry X-Request-Id from Nginx', /^[0-9a-f]{32}$/.test(health.headers.get('x-request-id') ?? ''));
check('API security headers present once', health.headers.get('x-content-type-options') === 'nosniff');
check('server version hidden', !/\d/.test(health.headers.get('server') ?? ''));
expectStatus('GET /api/docs (Swagger UI)', await call('GET', '/api/docs'), 200);
const docs = await call('GET', '/api/docs-json');
expectStatus('GET /api/docs-json', docs, 200);
check('OpenAPI lists booking endpoint', Boolean(docs.json?.paths?.['/api/events/{id}/book']));
// Frontend (VenuePass SPA served by the same Nginx)
const spa = await call('GET', '/');
expectStatus('GET / serves the SPA', spa, 200);
check('SPA shell is HTML', spa.headers.get('content-type')?.includes('text/html') && spa.text.includes('<div id="root">'));
check('SPA has a Content-Security-Policy', Boolean(spa.headers.get('content-security-policy')));
check('SPA shell is revalidated (no-cache)', spa.headers.get('cache-control') === 'no-cache');
const deepLink = await call('GET', '/admin/events');
check('client-side route survives a refresh', deepLink.status === 200 && deepLink.text.includes('<div id="root">'));
const asset = spa.text.match(/\/assets\/[^"]+\.js/)?.[0];
const assetResponse = asset ? await call('GET', asset) : undefined;
check('hashed asset is immutable JavaScript', Boolean(
  assetResponse?.status === 200 &&
    assetResponse.headers.get('content-type')?.includes('javascript') &&
    assetResponse.headers.get('cache-control')?.includes('immutable'),
));
expectStatus('missing asset is a real 404', await call('GET', '/assets/does-not-exist.js'), 404);
expectStatus('GET /api/unknown (API 404)', await call('GET', '/api/unknown'), 404);

// Auth
const email = `smoke-${run.toLowerCase()}@example.com`;
const registered = await call('POST', '/api/auth/register', {
  body: { name: 'Smoke Tester', email, password: 'Smoke1234' },
});
expectStatus('POST /api/auth/register', registered, 201);
check('registered as CUSTOMER', registered.json?.user?.role === 'CUSTOMER');
expectStatus(
  'register with role=ADMIN is rejected',
  await call('POST', '/api/auth/register', {
    body: { name: 'Escalate', email: `x-${email}`, password: 'Smoke1234', role: 'ADMIN' },
  }),
  400,
);
const customerLogin = await call('POST', '/api/auth/login', { body: { email, password: 'Smoke1234' } });
expectStatus('POST /api/auth/login (customer)', customerLogin, 200);
const customer = customerLogin.json?.accessToken;
const adminLogin = await call('POST', '/api/auth/login', {
  body: { email: adminEmail, password: adminPassword },
});
expectStatus('POST /api/auth/login (admin)', adminLogin, 200);
const admin = adminLogin.json?.accessToken;
expectStatus('POST /api/auth/login wrong password', await call('POST', '/api/auth/login', { body: { email, password: 'Wrong1234' } }), 401);
const me = await call('GET', '/api/auth/me', { token: customer });
expectStatus('GET /api/auth/me', me, 200);
check('me returns the customer', me.json?.email === email);
expectStatus('GET /api/auth/me without token', await call('GET', '/api/auth/me'), 401);

// Events (admin)
const startsAt = new Date(Date.now() + 20 * 24 * 3600 * 1000).toISOString();
const eventBody = {
  code: `SMOKE-${run}`,
  name: `Smoke Concert ${run}`,
  venue: 'Proxy Hall',
  category: 'CONCERT',
  startsAt,
  ticketPrice: 33.33,
  availableSeats: 5,
};
expectStatus('POST /api/events as customer', await call('POST', '/api/events', { token: customer, body: eventBody }), 403);
const created = await call('POST', '/api/events', { token: admin, body: eventBody });
expectStatus('POST /api/events as admin', created, 201);
const eventId = created.json?.id;
expectStatus('POST /api/events duplicate code', await call('POST', '/api/events', { token: admin, body: eventBody }), 409);

const listed = await call('GET', '/api/events?pageSize=100', { token: customer });
expectStatus('GET /api/events', listed, 200);
check('new event is listed', listed.json?.data?.some((e) => e.id === eventId));
const searched = await call('GET', `/api/events/search?name=${encodeURIComponent(`smoke concert ${run}`)}&category=CONCERT&maxPrice=50`, { token: customer });
expectStatus('GET /api/events/search', searched, 200);
check('search finds the event', searched.json?.data?.length === 1 && searched.json.data[0].id === eventId);
expectStatus('GET /api/events/search invalid range', await call('GET', '/api/events/search?minPrice=10&maxPrice=1', { token: customer }), 400);

const updated = await call('PUT', `/api/events/${eventId}`, { token: admin, body: { venue: 'Updated Hall' } });
expectStatus('PUT /api/events/:id', updated, 200);
check('venue updated', updated.json?.venue === 'Updated Hall');
const seats = await call('POST', `/api/events/${eventId}/add-seats`, { token: admin, body: { seats: 5 } });
expectStatus('POST /api/events/:id/add-seats', seats, 200);
check('seats increased to 10', seats.json?.availableSeats === 10);

// Bookings
const booked = await call('POST', `/api/events/${eventId}/book`, { token: customer, body: { tickets: 3 } });
expectStatus('POST /api/events/:id/book', booked, 201);
check('total is exact (3 x 33.33 = 99.99)', booked.json?.totalPrice === '99.99');
expectStatus('book more than available', await call('POST', `/api/events/${eventId}/book`, { token: customer, body: { tickets: 50 } }), 409);
expectStatus('book with fractional tickets', await call('POST', `/api/events/${eventId}/book`, { token: customer, body: { tickets: 1.5 } }), 400);
const mine = await call('GET', '/api/bookings/me', { token: customer });
expectStatus('GET /api/bookings/me', mine, 200);
check('booking listed and cancellable', mine.json?.data?.[0]?.id === booked.json?.id && mine.json.data[0].canCancel === true);
expectStatus('DELETE event with confirmed booking', await call('DELETE', `/api/events/${eventId}`, { token: admin }), 409);
expectStatus('cancel someone else’s booking (admin)', await call('POST', `/api/bookings/${booked.json?.id}/cancel`, { token: admin }), 403);
const cancelled = await call('POST', `/api/bookings/${booked.json?.id}/cancel`, { token: customer });
expectStatus('POST /api/bookings/:id/cancel', cancelled, 200);
check('status CANCELLED', cancelled.json?.status === 'CANCELLED');
expectStatus('cancel twice', await call('POST', `/api/bookings/${booked.json?.id}/cancel`, { token: customer }), 409);
const afterCancel = await call('GET', '/api/events?pageSize=100', { token: customer });
check('seats restored to 10', afterCancel.json?.data?.find((e) => e.id === eventId)?.availableSeats === 10);

expectStatus('DELETE /api/events/:id', await call('DELETE', `/api/events/${eventId}`, { token: admin }), 204);
const afterDelete = await call('GET', '/api/events?pageSize=100', { token: customer });
check('deleted event no longer listed', !afterDelete.json?.data?.some((e) => e.id === eventId));
const history = await call('GET', '/api/bookings/me', { token: customer });
check('booking history kept after deletion', history.json?.data?.some((b) => b.id === booked.json?.id));

console.log(failures === 0 ? '\nSmoke test passed.' : `\nSmoke test FAILED: ${failures} check(s).`);
process.exit(failures === 0 ? 0 : 1);
