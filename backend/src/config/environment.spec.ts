import { validateEnvironment } from './environment';

const validRaw = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnvironment', () => {
  it('applies safe defaults for optional settings', () => {
    const env = validateEnvironment(validRaw);

    expect(env).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DATABASE_URL: validRaw.DATABASE_URL,
      JWT_SECRET: validRaw.JWT_SECRET,
      JWT_EXPIRES_IN: '1h',
      BCRYPT_ROUNDS: 12,
      CORS_ORIGINS: ['http://localhost:5173'],
      AUTH_THROTTLE_LIMIT: 10,
      AUTH_THROTTLE_TTL_MS: 60000,
      LOG_LEVEL: 'log',
      TRUST_PROXY: false,
    });
  });

  it.each([
    ['1', 1],
    ['2', 2],
    ['false', false],
    ['0', false],
  ])('parses TRUST_PROXY=%s as %p (number of trusted proxy hops)', (value, expected) => {
    expect(validateEnvironment({ ...validRaw, TRUST_PROXY: value }).TRUST_PROXY).toBe(expected);
  });

  it('rejects TRUST_PROXY values that would trust arbitrary forwarding headers', () => {
    expect(() => validateEnvironment({ ...validRaw, TRUST_PROXY: 'true' })).toThrow(/TRUST_PROXY/);
  });

  it('parses numbers and a comma-separated list of CORS origins', () => {
    const env = validateEnvironment({
      ...validRaw,
      PORT: '8080',
      BCRYPT_ROUNDS: '4',
      CORS_ORIGINS: 'https://a.example.com, https://b.example.com',
    });

    expect(env.PORT).toBe(8080);
    expect(env.BCRYPT_ROUNDS).toBe(4);
    expect(env.CORS_ORIGINS).toEqual(['https://a.example.com', 'https://b.example.com']);
  });

  it.each(['DATABASE_URL', 'JWT_SECRET'])('fails fast when %s is missing', (key) => {
    const raw: Record<string, unknown> = { ...validRaw };
    delete raw[key];

    expect(() => validateEnvironment(raw)).toThrow(key);
  });

  it('rejects a JWT secret shorter than 32 characters', () => {
    expect(() => validateEnvironment({ ...validRaw, JWT_SECRET: 'too-short' })).toThrow(
      /JWT_SECRET/,
    );
  });

  it('rejects non-numeric numeric settings', () => {
    expect(() => validateEnvironment({ ...validRaw, PORT: 'eighty' })).toThrow(/PORT/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => validateEnvironment({ ...validRaw, NODE_ENV: 'staging-ish' })).toThrow(/NODE_ENV/);
  });
});
