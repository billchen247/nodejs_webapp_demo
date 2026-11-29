import mongoose, { Types } from 'mongoose';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';
import { User } from '../models/User.js';
import { shareTeam } from './teamService.js';

type PopulatedMessage = {
  _id: Types.ObjectId;
  conversation: Types.ObjectId;
  sender: { _id: Types.ObjectId; name: string } | null;
  content: string;
  createdAt: Date;
};

export function toMessageDto(m: PopulatedMessage) {
  return {
    id: String(m._id),
    conversation: String(m.conversation),
    sender: m.sender ? { id: String(m.sender._id), name: m.sender.name } : null,
    content: m.content,
    createdAt: m.createdAt.toISOString(),
  };
}

export async function assertParticipant(conversationId: string, userId: string) {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) throw notFound('Conversation not found');
  if (!conversation.participants.some((p) => String(p) === userId)) {
    throw forbidden('You are not a participant of this conversation');
  }
  return conversation;
}

export async function listConversations(userId: string) {
  const conversations = await Conversation.find({ participants: userId })
    .sort({ updatedAt: -1 })
    .populate<{ participants: { _id: Types.ObjectId; name: string }[] }>('participants', 'name')
    .lean();
  return Promise.all(
    conversations.map(async (c) => {
      const last = await Message.findOne({ conversation: c._id })
        .sort({ _id: -1 })
        .populate<{ sender: { _id: Types.ObjectId; name: string } | null }>('sender', 'name')
        .lean();
      return {
        id: String(c._id),
        type: c.type,
        team: c.team ? String(c.team) : null,
        participants: c.participants.map((p) => ({ id: String(p._id), name: p.name })),
        lastMessage: last ? toMessageDto(last as unknown as PopulatedMessage) : null,
        updatedAt: c.updatedAt.toISOString(),
      };
    }),
  );
}

export async function getOrCreateDirect(userId: string, otherId: string) {
  if (userId === otherId) throw badRequest('Cannot start a conversation with yourself');
  if (!(await User.exists({ _id: otherId }))) throw notFound('User not found');
  if (!(await shareTeam(userId, otherId))) throw forbidden('User is not in your team');

  const directKey = [userId, otherId].sort().join(':');
  let created = false;
  let conversation = await Conversation.findOne({ directKey });
  if (!conversation) {
    try {
      conversation = await Conversation.create({
        type: 'direct',
        directKey,
        participants: [userId, otherId].map((id) => new Types.ObjectId(id)),
      });
      created = true;
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
      conversation = await Conversation.findOne({ directKey });
    }
  }
  if (!conversation) throw notFound('Conversation not found');
  const users = await User.find({ _id: mongoose.trusted({ $in: conversation.participants }) }, 'name');
  return {
    created,
    conversation: {
      id: String(conversation._id),
      type: conversation.type,
      team: null,
      participants: users.map((u) => ({ id: String(u._id), name: u.name })),
      lastMessage: null,
      updatedAt: conversation.updatedAt.toISOString(),
    },
  };
}

export async function getMessages(userId: string, conversationId: string, limit: number, before?: string) {
  await assertParticipant(conversationId, userId);
  const query: Record<string, unknown> = { conversation: conversationId };
  if (before) query['_id'] = mongoose.trusted({ $lt: new Types.ObjectId(before) });
  const rows = await Message.find(query)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate<{ sender: { _id: Types.ObjectId; name: string } | null }>('sender', 'name')
    .lean();
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).reverse();
  return {
    messages: page.map((m) => toMessageDto(m as unknown as PopulatedMessage)),
    hasMore,
    nextCursor: hasMore && page[0] ? String(page[0]._id) : null,
  };
}
