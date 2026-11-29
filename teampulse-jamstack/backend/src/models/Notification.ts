import { Schema, model } from 'mongoose';

export const NOTIFICATION_TYPES = [
  'task_assigned',
  'task_updated',
  'task_completed',
  'task_deleted',
  'direct_message',
  'team_message',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

const notificationSchema = new Schema({
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: NOTIFICATION_TYPES, required: true },
  text: { type: String, required: true, maxlength: 300 },
  resourceType: { type: String, enum: ['task', 'conversation'], required: true },
  resourceId: { type: Schema.Types.ObjectId, required: true },
  read: { type: Boolean, default: false },
  timestamp: { type: Date, default: () => new Date() },
  eventId: { type: String, required: true },
});
// One notification per recipient per event.
notificationSchema.index({ recipient: 1, type: 1, resourceId: 1, eventId: 1 }, { unique: true });
notificationSchema.index({ recipient: 1, read: 1, timestamp: -1 });

export const Notification = model('Notification', notificationSchema);
