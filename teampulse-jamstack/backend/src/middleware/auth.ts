import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../services/tokenService.js';
import { unauthorized } from '../utils/errors.js';

const AUTH_KEY = Symbol('userId');
type WithAuth = Request & { [AUTH_KEY]?: string };

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const match = header ? /^Bearer (.+)$/.exec(header) : null;
  if (!match?.[1]) throw unauthorized();
  (req as WithAuth)[AUTH_KEY] = verifyAccessToken(match[1]).userId;
  next();
}

export function currentUserId(req: Request): string {
  const id = (req as WithAuth)[AUTH_KEY];
  if (!id) throw unauthorized();
  return id;
}
