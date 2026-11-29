import type { Request, Response } from 'express';
import { z } from 'zod';
import { currentUserId } from '../middleware/auth.js';
import { objectId } from '../middleware/validate.js';
import * as conversations from '../services/conversationService.js';

export async function list(req: Request, res: Response) {
  res.json({ conversations: await conversations.listConversations(currentUserId(req)) });
}

export async function createDirect(req: Request, res: Response) {
  const { userId } = z.object({ userId: objectId }).parse(req.body);
  const { created, conversation } = await conversations.getOrCreateDirect(currentUserId(req), userId);
  res.status(created ? 201 : 200).json({ conversation });
}

export async function messages(req: Request, res: Response) {
  const conversationId = objectId.parse(req.params['conversationId']);
  const query = z
    .object({
      limit: z.coerce.number().int().min(1).max(100).default(30),
      before: objectId.optional(),
    })
    .parse({
      limit: req.query['limit'],
      before: typeof req.query['before'] === 'string' ? req.query['before'] : undefined,
    });
  res.json(await conversations.getMessages(currentUserId(req), conversationId, query.limit, query.before));
}
