import type { Request, Response } from 'express';
import { z } from 'zod';
import { currentUserId } from '../middleware/auth.js';
import { objectId } from '../middleware/validate.js';
import { TASK_STATUSES } from '../models/Task.js';
import * as tasks from '../services/taskService.js';

const status = z.enum(TASK_STATUSES);
const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  status: status.optional(),
  assignee: objectId.nullable().optional(),
  teamId: objectId.optional(),
});
const updateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(5000).optional(),
    status: status.optional(),
    assignee: objectId.nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' });
const listSchema = z.object({ status: status.optional(), assignee: objectId.optional() });

const taskId = (req: Request) => objectId.parse(req.params['taskId']);

export async function list(req: Request, res: Response) {
  const filters = listSchema.parse({ status: req.query['status'], assignee: req.query['assignee'] });
  res.json({ tasks: await tasks.listTasks(currentUserId(req), filters) });
}

export async function get(req: Request, res: Response) {
  res.json({ task: await tasks.getTask(currentUserId(req), taskId(req)) });
}

export async function create(req: Request, res: Response) {
  res.status(201).json({ task: await tasks.createTask(currentUserId(req), createSchema.parse(req.body)) });
}

export async function update(req: Request, res: Response) {
  const task = await tasks.updateTask(currentUserId(req), taskId(req), updateSchema.parse(req.body));
  res.json({ task });
}

export async function updateStatus(req: Request, res: Response) {
  const { status: next } = z.object({ status }).parse(req.body);
  res.json({ task: await tasks.updateTask(currentUserId(req), taskId(req), { status: next }) });
}

export async function remove(req: Request, res: Response) {
  await tasks.deleteTask(currentUserId(req), taskId(req));
  res.status(204).end();
}
