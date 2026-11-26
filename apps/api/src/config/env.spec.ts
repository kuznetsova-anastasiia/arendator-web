import { validateEnv } from './env.js';

const validEnv = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  SMTP_HOST: 'localhost',
  SMTP_PORT: '1025',
  S3_ENDPOINT: 'http://localhost:9000',
  S3_BUCKET: 'arendator',
  S3_ACCESS_KEY: 'key',
  S3_SECRET_KEY: 'secret',
};

describe('validateEnv', () => {
  it('applies defaults and coerces numbers', () => {
    const env = validateEnv(validEnv);

    expect(env.PORT).toBe(3000);
    expect(env.SMTP_PORT).toBe(1025);
    expect(env.NODE_ENV).toBe('development');
  });

  it('throws when a required variable is missing', () => {
    const { DATABASE_URL: _, ...withoutDatabase } = validEnv;

    expect(() => validateEnv(withoutDatabase)).toThrow(/DATABASE_URL/);
  });
});
