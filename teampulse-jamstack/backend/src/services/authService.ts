import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { getEnv } from '../config/env.js';
import { RefreshTokenSession } from '../models/RefreshTokenSession.js';
import { User } from '../models/User.js';
import { unauthorized } from '../utils/errors.js';
import { sha256 } from '../utils/hash.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from './tokenService.js';

export const bcryptRounds = (): number => (getEnv().NODE_ENV === 'test' ? 4 : 12);

// Compared against when the user does not exist, so timing does not reveal valid emails.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 4);

export function toPublicUser(u: { _id: Types.ObjectId; name: string; email: string }) {
  return { id: String(u._id), name: u.name, email: u.email };
}

async function issueRefreshToken(
  userId: string,
  sessionId: string,
  preassignedId?: Types.ObjectId,
): Promise<string> {
  const token = signRefreshToken(userId, sessionId);
  const claims = verifyRefreshToken(token);
  await RefreshTokenSession.create({
    ...(preassignedId ? { _id: preassignedId } : {}),
    user: userId,
    tokenHash: sha256(token),
    sessionId,
    jti: claims.jti,
    expiresAt: new Date(claims.exp * 1000),
  });
  return token;
}

export async function login(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  const userId = String(user._id);
  const refreshToken = await issueRefreshToken(userId, randomUUID());
  return { user: toPublicUser(user), accessToken: signAccessToken(userId), refreshToken };
}

async function revokeSessionChain(sessionId: string): Promise<void> {
  await RefreshTokenSession.updateMany({ sessionId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

export async function refresh(refreshToken: string) {
  const claims = verifyRefreshToken(refreshToken);
  const record = await RefreshTokenSession.findOne({ tokenHash: sha256(refreshToken) });
  if (!record || String(record.user) !== claims.userId) {
    throw unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');
  }
  if (record.revokedAt) {
    // A rotated token being presented again means it may have been stolen: kill the whole chain.
    if (record.replacedBy) {
      await revokeSessionChain(record.sessionId);
      throw unauthorized('Refresh token reuse detected', 'REFRESH_TOKEN_REUSED');
    }
    throw unauthorized('Refresh token revoked', 'REFRESH_TOKEN_REVOKED');
  }
  if (record.expiresAt.getTime() <= Date.now()) {
    throw unauthorized('Refresh token expired', 'INVALID_REFRESH_TOKEN');
  }
  const user = await User.findById(claims.userId);
  if (!user) throw unauthorized('Invalid refresh token', 'INVALID_REFRESH_TOKEN');

  // Atomic claim: only one request can flip revokedAt from null; a concurrent loser is treated as reuse.
  const newId = new Types.ObjectId();
  const claimed = await RefreshTokenSession.findOneAndUpdate(
    { _id: record._id, revokedAt: null },
    { $set: { revokedAt: new Date(), replacedBy: newId } },
  );
  if (!claimed) {
    await revokeSessionChain(record.sessionId);
    throw unauthorized('Refresh token reuse detected', 'REFRESH_TOKEN_REUSED');
  }
  const newRefresh = await issueRefreshToken(claims.userId, record.sessionId, newId);
  return { accessToken: signAccessToken(claims.userId), refreshToken: newRefresh };
}

/** Idempotent: never reveals whether the token was valid. */
export async function logout(refreshToken: string): Promise<void> {
  let sessionId: string | undefined;
  try {
    sessionId = verifyRefreshToken(refreshToken).sessionId;
  } catch {
    return;
  }
  await revokeSessionChain(sessionId);
}
