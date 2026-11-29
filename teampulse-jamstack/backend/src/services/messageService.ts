import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { buildEnvelope, sendToUsers } from '../websocket/registry.js';
import { assertParticipant, toMessageDto } from './conversationService.js';
import { notify } from './notificationService.js';

export interface SentMessage {
  message: ReturnType<typeof toMessageDto>;
  eventId: string;
}

/** Persist first, then broadcast and notify. Throws HttpError when the sender is not a participant. */
export async function sendMessage(userId: string, conversationId: string, content: string): Promise<SentMessage> {
  const conversation = await assertParticipant(conversationId, userId);
  const sender = await User.findById(userId, 'name');
  const saved = await Message.create({ conversation: conversation._id, sender: userId, content });
  await Conversation.updateOne({ _id: conversation._id }, { $set: { updatedAt: new Date() } });

  const message = toMessageDto({
    _id: saved._id,
    conversation: conversation._id,
    sender: sender ? { _id: sender._id, name: sender.name } : null,
    content: saved.content,
    createdAt: saved.createdAt,
  });
  const eventId = `message-${message.id}`;
  const participants = conversation.participants.map(String);
  sendToUsers(participants, buildEnvelope('CHAT_MESSAGE', message, eventId));

  const preview = content.length > 80 ? `${content.slice(0, 77)}...` : content;
  const name = sender?.name ?? 'Someone';
  await notify({
    recipients: participants.filter((p) => p !== userId),
    type: conversation.type === 'direct' ? 'direct_message' : 'team_message',
    text: conversation.type === 'direct' ? `${name}: ${preview}` : `${name} in team chat: ${preview}`,
    resourceType: 'conversation',
    resourceId: String(conversation._id),
    eventId,
  });
  return { message, eventId };
}
