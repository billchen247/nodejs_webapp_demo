import type { Types } from 'mongoose';
import { Notification, type NotificationType } from '../models/Notification.js';
import { buildEnvelope, sendToUsers } from '../websocket/registry.js';

export function toNotificationDto(n: {
  _id: Types.ObjectId;
  type: string;
  text: string;
  resourceType: string;
  resourceId: Types.ObjectId;
  read: boolean;
  timestamp: Date;
  eventId: string;
}) {
  return {
    id: String(n._id),
    type: n.type,
    text: n.text,
    resourceType: n.resourceType,
    resourceId: String(n.resourceId),
    read: n.read,
    timestamp: n.timestamp.toISOString(),
    eventId: n.eventId,
  };
}

export interface NotifyInput {
  recipients: Iterable<string>;
  type: NotificationType;
  text: string;
  resourceType: 'task' | 'conversation';
  resourceId: string;
  eventId: string;
}

/**
 * Single code path: persist (idempotently, one per recipient per event) then publish in real time.
 * Only newly created notifications are published, so replays never produce duplicates.
 */
export async function notify(input: NotifyInput): Promise<void> {
  for (const recipient of new Set(input.recipients)) {
    const key = { recipient, type: input.type, resourceId: input.resourceId, eventId: input.eventId };
    const result = await Notification.updateOne(
      key,
      {
        $setOnInsert: {
          text: input.text.slice(0, 300),
          resourceType: input.resourceType,
          read: false,
          timestamp: new Date(),
        },
      },
      { upsert: true },
    );
    if (result.upsertedCount === 0) continue;
    const doc = await Notification.findById(result.upsertedId);
    if (doc) sendToUsers([recipient], buildEnvelope('NOTIFICATION', toNotificationDto(doc), input.eventId));
  }
}
