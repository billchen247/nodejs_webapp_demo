import { existsSync } from 'node:fs';
import { z } from 'zod';

const duration = z.string().regex(/^\d+[smhd]$/, 'Use a duration such as 15m, 7d');

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(0).max(65535).default(3000),
    MONGODB_URI: z.string().min(1),
    CLIENT_ORIGIN: z.string().url(),
    JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
    JWT_REFRESH_SECRET: z.string().min(32, 'must be at least 32 characters'),
    ACCESS_TOKEN_EXPIRES_IN: duration.default('15m'),
    REFRESH_TOKEN_EXPIRES_IN: duration.default('7d'),
  })
  .refine((v) => v.JWT_ACCESS_SECRET !== v.JWT_REFRESH_SECRET, {
    message: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ',
    path: ['JWT_REFRESH_SECRET'],
  });

export type Env = z.infer<typeof schema> & {
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
};

export function parseDurationSeconds(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) throw new Error(`Invalid duration: ${value}`);
  const unit = { s: 1, m: 60, h: 3600, d: 86400 }[match[2] as 's' | 'm' | 'h' | 'd'];
  return Number(match[1]) * unit;
}

/** Validates environment variables and fails fast with a readable message. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((i) => `  - ${i.path.join('.') || 'env'}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  const data = result.data;
  return {
    ...data,
    CLIENT_ORIGIN: data.CLIENT_ORIGIN.replace(/\/+$/, ''),
    accessTokenTtlSeconds: parseDurationSeconds(data.ACCESS_TOKEN_EXPIRES_IN),
    refreshTokenTtlSeconds: parseDurationSeconds(data.REFRESH_TOKEN_EXPIRES_IN),
  };
}

let cached: Env | undefined;

/** Lazily loads (and caches) the validated environment. Reads a local .env file if present. */
export function getEnv(): Env {
  if (!cached) {
    if (existsSync('.env')) process.loadEnvFile('.env');
    cached = loadEnv();
  }
  return cached;
}

export function resetEnvCache(): void {
  cached = undefined;
}
