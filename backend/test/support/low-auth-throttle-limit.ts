/**
 * Imported before the app module by the rate-limit spec: configuration is read once when
 * AppModule loads, so the low limit must be in place before that import runs.
 */
process.env.AUTH_THROTTLE_LIMIT = '3';
