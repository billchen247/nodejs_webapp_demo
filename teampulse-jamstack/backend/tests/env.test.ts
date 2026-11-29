import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';

const valid = {
  MONGODB_URI: 'mongodb://localhost/x',
  CLIENT_ORIGIN: 'http://localhost:5173/',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('loadEnv', () => {
  it('parses a valid environment and normalises the origin', () => {
    const env = loadEnv(valid);
    expect(env.CLIENT_ORIGIN).toBe('http://localhost:5173');
    expect(env.accessTokenTtlSeconds).toBe(900);
    expect(env.refreshTokenTtlSeconds).toBe(604800);
  });
  it('fails fast on missing, short or identical secrets', () => {
    expect(() => loadEnv({ ...valid, JWT_ACCESS_SECRET: undefined })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => loadEnv({ ...valid, JWT_REFRESH_SECRET: 'short' })).toThrow(/JWT_REFRESH_SECRET/);
    expect(() => loadEnv({ ...valid, JWT_REFRESH_SECRET: valid.JWT_ACCESS_SECRET })).toThrow(/differ/);
    expect(() => loadEnv({ ...valid, MONGODB_URI: undefined })).toThrow(/MONGODB_URI/);
  });
});
