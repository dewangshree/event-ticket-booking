/**
 * Typed, validated application configuration.
 *
 * Validation runs once at start-up (via ConfigModule) so a misconfigured deployment
 * fails immediately instead of at the first request that needs a missing value.
 */
export const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;
export const LOG_LEVELS = ['error', 'warn', 'log', 'debug', 'verbose'] as const;

export interface Environment {
  NODE_ENV: (typeof NODE_ENVIRONMENTS)[number];
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  BCRYPT_ROUNDS: number;
  CORS_ORIGINS: string[];
  AUTH_THROTTLE_LIMIT: number;
  AUTH_THROTTLE_TTL_MS: number;
  LOG_LEVEL: (typeof LOG_LEVELS)[number];
  /**
   * Number of reverse proxies in front of the API (1 behind Nginx), or false when exposed
   * directly. Express then takes the client IP from that many right-most X-Forwarded-For
   * entries, so values a client writes further left are never trusted.
   */
  TRUST_PROXY: false | number;
}

const MIN_JWT_SECRET_LENGTH = 32;

export function validateEnvironment(raw: Record<string, unknown>): Environment {
  const errors: string[] = [];

  const text = (key: string, fallback?: string): string => {
    const value = typeof raw[key] === 'string' ? raw[key].trim() : '';
    if (value) return value;
    if (fallback === undefined) errors.push(`${key} is required`);
    return fallback ?? '';
  };

  const integer = (key: string, fallback: number): number => {
    const value = raw[key];
    if (value === undefined || value === '') return fallback;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 0) {
      errors.push(`${key} must be a non-negative integer`);
      return fallback;
    }
    return parsed;
  };

  const oneOf = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
    const value = text(key, fallback);
    if ((allowed as readonly string[]).includes(value)) return value as T;
    errors.push(`${key} must be one of: ${allowed.join(', ')}`);
    return fallback;
  };

  const trustProxy = (): false | number => {
    const value = text('TRUST_PROXY', 'false');
    if (value === 'false' || value === '0') return false;
    const hops = Number(value);
    if (Number.isInteger(hops) && hops > 0) return hops;
    errors.push('TRUST_PROXY must be false or a positive number of proxy hops');
    return false;
  };

  const jwtSecret = text('JWT_SECRET');
  if (jwtSecret && jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    errors.push(`JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long`);
  }

  const environment: Environment = {
    NODE_ENV: oneOf('NODE_ENV', NODE_ENVIRONMENTS, 'development'),
    PORT: integer('PORT', 3000),
    DATABASE_URL: text('DATABASE_URL'),
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: text('JWT_EXPIRES_IN', '1h'),
    BCRYPT_ROUNDS: integer('BCRYPT_ROUNDS', 12),
    CORS_ORIGINS: text('CORS_ORIGINS', 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    AUTH_THROTTLE_LIMIT: integer('AUTH_THROTTLE_LIMIT', 10),
    AUTH_THROTTLE_TTL_MS: integer('AUTH_THROTTLE_TTL_MS', 60_000),
    LOG_LEVEL: oneOf('LOG_LEVEL', LOG_LEVELS, 'log'),
    TRUST_PROXY: trustProxy(),
  };

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n - ${errors.join('\n - ')}`);
  }
  return environment;
}
