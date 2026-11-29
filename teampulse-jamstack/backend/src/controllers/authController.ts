import type { Request, Response } from 'express';
import { z } from 'zod';
import { currentUserId } from '../middleware/auth.js';
import { User } from '../models/User.js';
import * as authService from '../services/authService.js';
import { notFound } from '../utils/errors.js';

const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200) });
const tokenSchema = z.object({ refreshToken: z.string().min(1).max(4096) });

export async function login(req: Request, res: Response) {
  const { email, password } = loginSchema.parse(req.body);
  res.json(await authService.login(email, password));
}

export async function refresh(req: Request, res: Response) {
  const { refreshToken } = tokenSchema.parse(req.body);
  res.json(await authService.refresh(refreshToken));
}

export async function logout(req: Request, res: Response) {
  const { refreshToken } = tokenSchema.parse(req.body);
  await authService.logout(refreshToken);
  res.status(204).end();
}

export async function me(req: Request, res: Response) {
  const user = await User.findById(currentUserId(req));
  if (!user) throw notFound('User not found');
  res.json({ user: authService.toPublicUser(user) });
}
