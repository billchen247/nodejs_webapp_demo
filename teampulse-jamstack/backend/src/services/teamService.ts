import mongoose from 'mongoose';
import { Team } from '../models/Team.js';
import { User } from '../models/User.js';
import { forbidden, notFound } from '../utils/errors.js';

export async function teamsForUser(userId: string) {
  return Team.find({ members: userId }).sort({ createdAt: 1 });
}

export async function assertTeamMember(teamId: string, userId: string) {
  const team = await Team.findById(teamId);
  if (!team) throw notFound('Team not found');
  if (!team.members.some((m) => String(m) === userId)) throw forbidden('Not a member of this team');
  return team;
}

export async function usersSharingTeam(userId: string) {
  const teams = await teamsForUser(userId);
  const ids = new Set<string>([userId]);
  for (const t of teams) for (const m of t.members) ids.add(String(m));
  return User.find({ _id: mongoose.trusted({ $in: [...ids] }) }, 'name email').sort({ name: 1 });
}

export async function shareTeam(a: string, b: string): Promise<boolean> {
  return (await Team.exists({ members: mongoose.trusted({ $all: [a, b] }) })) !== null;
}
