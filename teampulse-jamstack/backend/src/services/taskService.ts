import { randomUUID } from 'node:crypto';
import mongoose, { type Types } from 'mongoose';
import { Task, type TaskStatus } from '../models/Task.js';
import { Team } from '../models/Team.js';
import { User } from '../models/User.js';
import { badRequest, forbidden, notFound } from '../utils/errors.js';
import { buildEnvelope, sendToUsers } from '../websocket/registry.js';
import { notify } from './notificationService.js';
import { assertTeamMember, teamsForUser } from './teamService.js';

type Populated = {
  _id: Types.ObjectId;
  title: string;
  description: string;
  status: TaskStatus;
  creator: { _id: Types.ObjectId; name: string } | null;
  assignee: { _id: Types.ObjectId; name: string } | null;
  team: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export function toTaskDto(t: Populated) {
  return {
    id: String(t._id),
    title: t.title,
    description: t.description,
    status: t.status,
    creator: t.creator ? { id: String(t.creator._id), name: t.creator.name } : null,
    assignee: t.assignee ? { id: String(t.assignee._id), name: t.assignee.name } : null,
    team: String(t.team),
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

const populate = [
  { path: 'creator', select: 'name' },
  { path: 'assignee', select: 'name' },
];

async function loadDto(id: Types.ObjectId | string) {
  const task = await Task.findById(id).populate(populate).lean<Populated>();
  if (!task) throw notFound('Task not found');
  return toTaskDto(task);
}

async function loadAuthorized(taskId: string, userId: string) {
  const task = await Task.findById(taskId);
  if (!task) throw notFound('Task not found');
  const team = await assertTeamMember(String(task.team), userId);
  return { task, team };
}

async function assertAssignee(assigneeId: string | null | undefined, teamId: string) {
  if (!assigneeId) return;
  const team = await Team.findById(teamId);
  if (!team?.members.some((m) => String(m) === assigneeId)) {
    throw badRequest('Assignee must be a member of the task team', 'INVALID_ASSIGNEE');
  }
}

async function actorName(userId: string): Promise<string> {
  return (await User.findById(userId, 'name'))?.name ?? 'Someone';
}

function broadcast(type: 'TASK_CREATED' | 'TASK_UPDATED' | 'TASK_DELETED', team: { members: unknown[] }, payload: unknown, eventId: string) {
  sendToUsers(team.members.map(String), buildEnvelope(type, payload, eventId));
}

export interface TaskFilters {
  status?: TaskStatus | undefined;
  assignee?: string | undefined;
}

export async function listTasks(userId: string, filters: TaskFilters) {
  const teams = await teamsForUser(userId);
  const query: Record<string, unknown> = { team: mongoose.trusted({ $in: teams.map((t) => t._id) }) };
  if (filters.status) query['status'] = filters.status;
  if (filters.assignee) query['assignee'] = filters.assignee;
  const tasks = await Task.find(query).sort({ createdAt: -1 }).populate(populate).lean<Populated[]>();
  return tasks.map(toTaskDto);
}

export async function getTask(userId: string, taskId: string) {
  await loadAuthorized(taskId, userId);
  return loadDto(taskId);
}

export interface CreateTaskInput {
  title: string;
  description?: string | undefined;
  status?: TaskStatus | undefined;
  assignee?: string | null | undefined;
  teamId?: string | undefined;
}

export async function createTask(userId: string, input: CreateTaskInput) {
  let teamId = input.teamId;
  if (!teamId) {
    const first = (await teamsForUser(userId))[0];
    if (!first) throw forbidden('You are not a member of any team');
    teamId = String(first._id);
  }
  const team = await assertTeamMember(teamId, userId);
  await assertAssignee(input.assignee, teamId);
  const task = await Task.create({
    title: input.title,
    description: input.description ?? '',
    status: input.status ?? 'To Do',
    creator: userId,
    assignee: input.assignee ?? null,
    team: teamId,
  });
  const dto = await loadDto(task._id);
  const eventId = `task-created-${task._id}-${randomUUID()}`;
  broadcast('TASK_CREATED', team, dto, eventId);
  if (input.assignee && input.assignee !== userId) {
    await notify({
      recipients: [input.assignee],
      type: 'task_assigned',
      text: `${await actorName(userId)} assigned you "${dto.title}"`,
      resourceType: 'task',
      resourceId: dto.id,
      eventId,
    });
  }
  return dto;
}

export interface UpdateTaskInput {
  title?: string | undefined;
  description?: string | undefined;
  status?: TaskStatus | undefined;
  assignee?: string | null | undefined;
}

export async function updateTask(userId: string, taskId: string, input: UpdateTaskInput) {
  const { task, team } = await loadAuthorized(taskId, userId);
  if (input.assignee !== undefined) await assertAssignee(input.assignee, String(task.team));

  const previousStatus = task.status;
  const previousAssignee = task.assignee ? String(task.assignee) : null;
  let changed = false;
  if (input.title !== undefined && input.title !== task.title) ((task.title = input.title), (changed = true));
  if (input.description !== undefined && input.description !== task.description) {
    task.description = input.description;
    changed = true;
  }
  if (input.status !== undefined && input.status !== task.status) ((task.status = input.status), (changed = true));
  if (input.assignee !== undefined && (input.assignee ?? null) !== previousAssignee) {
    task.assignee = (input.assignee ?? null) as never;
    changed = true;
  }
  if (!changed) return loadDto(task._id);
  await task.save();

  const dto = await loadDto(task._id);
  const eventId = `task-updated-${task._id}-${randomUUID()}`;
  broadcast('TASK_UPDATED', team, dto, eventId);

  const name = await actorName(userId);
  const newAssignee = dto.assignee?.id ?? null;
  const assigneeChanged = newAssignee !== previousAssignee;
  const completed = task.status === 'Done' && previousStatus !== 'Done';

  if (assigneeChanged && newAssignee && newAssignee !== userId) {
    await notify({
      recipients: [newAssignee],
      type: 'task_assigned',
      text: `${name} assigned you "${dto.title}"`,
      resourceType: 'task',
      resourceId: dto.id,
      eventId,
    });
  }
  // Creator and current assignee, minus the actor, minus a new assignee who already got "assigned".
  const others = new Set<string>();
  if (dto.creator) others.add(dto.creator.id);
  if (newAssignee && !assigneeChanged) others.add(newAssignee);
  others.delete(userId);
  await notify({
    recipients: others,
    type: completed ? 'task_completed' : 'task_updated',
    text: completed ? `${name} completed "${dto.title}"` : `${name} updated "${dto.title}"`,
    resourceType: 'task',
    resourceId: dto.id,
    eventId,
  });
  return dto;
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const { task, team } = await loadAuthorized(taskId, userId);
  const dto = await loadDto(task._id);
  await task.deleteOne();
  const eventId = `task-deleted-${task._id}-${randomUUID()}`;
  broadcast('TASK_DELETED', team, { id: dto.id, team: dto.team, title: dto.title }, eventId);
  const recipients = new Set<string>();
  if (dto.creator) recipients.add(dto.creator.id);
  if (dto.assignee) recipients.add(dto.assignee.id);
  recipients.delete(userId);
  await notify({
    recipients,
    type: 'task_deleted',
    text: `${await actorName(userId)} deleted "${dto.title}"`,
    resourceType: 'task',
    resourceId: dto.id,
    eventId,
  });
}
