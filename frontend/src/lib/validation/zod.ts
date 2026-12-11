import { z } from 'zod';

/**
 * The single entry point for Zod in the app.
 *
 * Zod 4 probes `new Function()` on first object parse to decide whether it can JIT-compile
 * parsers. Our CSP forbids eval, so the probe always fails and the browser logs a violation.
 * Running jitless skips the probe; the CSP stays strict.
 */
z.config({ jitless: true });

export { z };
