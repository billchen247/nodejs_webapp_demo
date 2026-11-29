import { Schema, model } from 'mongoose';

const refreshTokenSessionSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  /** SHA-256 of the refresh token. The raw token is never stored. */
  tokenHash: { type: String, required: true, unique: true },
  /** Shared by every token in one rotation chain (one login). */
  sessionId: { type: String, required: true, index: true },
  jti: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
  replacedBy: { type: Schema.Types.ObjectId, ref: 'RefreshTokenSession', default: null },
  createdAt: { type: Date, default: () => new Date() },
});
// Housekeeping only: expiry/revocation are always checked explicitly in code.
// Documents are kept 1 day past expiry so reuse of an expired token can still be reported.
refreshTokenSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 });
refreshTokenSessionSchema.index({ user: 1 });

export const RefreshTokenSession = model('RefreshTokenSession', refreshTokenSessionSchema);
