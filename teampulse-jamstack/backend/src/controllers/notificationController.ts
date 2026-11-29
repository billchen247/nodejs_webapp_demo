import type { Request, Response } from 'express';
import { z } from 'zod';
import { currentUserId } from '../middleware/auth.js';
import { objectId } from '../middleware/validate.js';
import { Notification } from '../models/Notification.js';
import { toNotificationDto } from '../services/notificationService.js';
import { notFound } from '../utils/errors.js';

export async function list(req: Request, res: Response) {
  const { limit } = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50) }).parse({
    limit: req.query['limit'],
  });
  const rows = await Notification.find({ recipient: currentUserId(req) }).sort({ timestamp: -1, _id: -1 }).limit(limit);
  res.json({ notifications: rows.map(toNotificationDto) });
}

export async function unreadCount(req: Request, res: Response) {
  res.json({ count: await Notification.countDocuments({ recipient: currentUserId(req), read: false }) });
}

export async function markRead(req: Request, res: Response) {
  const id = objectId.parse(req.params['notificationId']);
  // Scoping by recipient means other users' notifications look nonexistent.
  const doc = await Notification.findOneAndUpdate(
    { _id: id, recipient: currentUserId(req) },
    { $set: { read: true } },
    { returnDocument: 'after' },
  );
  if (!doc) throw notFound('Notification not found');
  res.json({ notification: toNotificationDto(doc) });
}

export async function markAllRead(req: Request, res: Response) {
  const r = await Notification.updateMany({ recipient: currentUserId(req), read: false }, { $set: { read: true } });
  res.json({ updated: r.modifiedCount });
}
