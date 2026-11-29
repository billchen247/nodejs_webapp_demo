import mongoose from 'mongoose';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { currentUserId } from '../middleware/auth.js';
import { objectId } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { toPublicUser } from '../services/authService.js';
import { assertTeamMember, teamsForUser, usersSharingTeam } from '../services/teamService.js';
import { notFound } from '../utils/errors.js';

export async function listUsers(req: Request, res: Response) {
  const users = await usersSharingTeam(currentUserId(req));
  res.json({ users: users.map(toPublicUser) });
}

export async function updateMe(req: Request, res: Response) {
  const { name } = z.object({ name: z.string().trim().min(1).max(80) }).parse(req.body);
  const user = await User.findByIdAndUpdate(currentUserId(req), { $set: { name } }, { returnDocument: 'after' });
  if (!user) throw notFound('User not found');
  res.json({ user: toPublicUser(user) });
}

export async function listTeams(req: Request, res: Response) {
  const teams = await teamsForUser(currentUserId(req));
  res.json({
    teams: teams.map((t) => ({ id: String(t._id), name: t.name, description: t.description })),
  });
}

export async function teamMembers(req: Request, res: Response) {
  const teamId = objectId.parse(req.params['teamId']);
  const team = await assertTeamMember(teamId, currentUserId(req));
  const members = await User.find({ _id: mongoose.trusted({ $in: team.members }) }, 'name email').sort({ name: 1 });
  res.json({ members: members.map(toPublicUser) });
}
