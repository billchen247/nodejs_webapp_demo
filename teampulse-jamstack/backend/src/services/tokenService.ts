import { randomUUID } from 'node:crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { unauthorized } from '../utils/errors.js';

export const ISSUER = 'teampulse-api';
export const ACCESS_AUDIENCE = 'teampulse:access';
export const REFRESH_AUDIENCE = 'teampulse:refresh';

export interface AccessClaims {
  userId: string;
  jti: string;
  exp: number;
}
export interface RefreshClaims {
  userId: string;
  sessionId: string;
  jti: string;
  exp: number;
}

export function signAccessToken(userId: string): string {
  const env = getEnv();
  return jwt.sign({ typ: 'access' }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    issuer: ISSUER,
    audience: ACCESS_AUDIENCE,
    expiresIn: env.accessTokenTtlSeconds,
    jwtid: randomUUID(),
  });
}

export function signRefreshToken(userId: string, sessionId: string): string {
  const env = getEnv();
  return jwt.sign({ typ: 'refresh', sid: sessionId }, env.JWT_REFRESH_SECRET, {
    algorithm: 'HS256',
    subject: userId,
    issuer: ISSUER,
    audience: REFRESH_AUDIENCE,
    expiresIn: env.refreshTokenTtlSeconds,
    jwtid: randomUUID(),
  });
}

function asPayload(decoded: string | JwtPayload): JwtPayload {
  if (typeof decoded === 'string') throw new Error('Unexpected token payload');
  return decoded;
}

/** Throws an HttpError(401) with code TOKEN_EXPIRED or INVALID_TOKEN. */
export function verifyAccessToken(token: string): AccessClaims {
  try {
    const p = asPayload(
      jwt.verify(token, getEnv().JWT_ACCESS_SECRET, {
        algorithms: ['HS256'],
        issuer: ISSUER,
        audience: ACCESS_AUDIENCE,
      }),
    );
    if (p['typ'] !== 'access' || !p.sub || !p.jti || !p.exp) throw new Error('bad claims');
    return { userId: p.sub, jti: p.jti, exp: p.exp };
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) throw unauthorized('Access token expired', 'TOKEN_EXPIRED');
    throw unauthorized('Invalid access token', 'INVALID_TOKEN');
  }
}

export function verifyRefreshToken(token: string): RefreshClaims {
  try {
    const p = asPayload(
      jwt.verify(token, getEnv().JWT_REFRESH_SECRET, {
        algorithms: ['HS256'],
        issuer: ISSUER,
        audience: REFRESH_AUDIENCE,
      }),
    );
    const sid = p['sid'];
    if (p['typ'] !== 'refresh' || typeof sid !== 'string' || !p.sub || !p.jti || !p.exp) {
      throw new Error('bad claims');
    }
    return { userId: p.sub, sessionId: sid, jti: p.jti, exp: p.exp };
  } catch {
    throw unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }
}
