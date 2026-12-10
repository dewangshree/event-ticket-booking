/**
 * Imported before AppModule by the proxy-trust spec: simulates running behind one reverse
 * proxy (Nginx) with a small login limit. Configuration is read once when AppModule loads.
 */
process.env.TRUST_PROXY = '1';
process.env.AUTH_THROTTLE_LIMIT = '2';
