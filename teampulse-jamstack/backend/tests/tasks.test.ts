import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { Notification } from '../src/models/Notification.js';
import { notify } from '../src/services/notificationService.js';
import { app, bearer, createOutsider, loginAs, seed, type Session } from './helpers.js';

let alice: Session, bob: Session, carol: Session;
beforeEach(async () => {
  await seed();
  [alice, bob, carol] = await Promise.all([loginAs('alice'), loginAs('bob'), loginAs('carol')]);
});

const create = (s: Session, body: object) => request(app).post('/api/tasks').set(bearer(s)).send(body);
const notifs = (userId: string) => Notification.find({ recipient: userId }).lean();

describe('task CRUD and authorization', () => {
  it('requires authentication', async () => {
    expect((await request(app).get('/api/tasks')).status).toBe(401);
  });

  it('lists seeded tasks with filters', async () => {
    const all = await request(app).get('/api/tasks').set(bearer(alice));
    expect(all.body.tasks.length).toBe(4);
    const done = await request(app).get('/api/tasks?status=Done').set(bearer(alice));
    expect(done.body.tasks.every((t: { status: string }) => t.status === 'Done')).toBe(true);
    const mine = await request(app).get(`/api/tasks?assignee=${bob.id}`).set(bearer(alice));
    expect(mine.body.tasks.every((t: { assignee: { id: string } }) => t.assignee.id === bob.id)).toBe(true);
  });

  it('creates, reads, updates, changes status and deletes', async () => {
    const created = await create(alice, { title: 'Ship it', description: 'now', assignee: bob.id });
    expect(created.status).toBe(201);
    const id = created.body.task.id;
    expect(created.body.task).toMatchObject({ title: 'Ship it', status: 'To Do', creator: { id: alice.id }, assignee: { id: bob.id } });

    expect((await request(app).get(`/api/tasks/${id}`).set(bearer(carol))).body.task.title).toBe('Ship it');
    const put = await request(app).put(`/api/tasks/${id}`).set(bearer(carol)).send({ title: 'Ship it v2', assignee: carol.id });
    expect(put.body.task).toMatchObject({ title: 'Ship it v2', assignee: { id: carol.id } });
    const patch = await request(app).patch(`/api/tasks/${id}/status`).set(bearer(bob)).send({ status: 'In Progress' });
    expect(patch.body.task.status).toBe('In Progress');
    expect((await request(app).delete(`/api/tasks/${id}`).set(bearer(alice))).status).toBe(204);
    expect((await request(app).get(`/api/tasks/${id}`).set(bearer(alice))).status).toBe(404);
  });

  it('validates input and blocks operator injection', async () => {
    expect((await create(alice, { title: '' })).status).toBe(400);
    expect((await create(alice, { title: 'x', status: 'Nope' })).status).toBe(400);
    expect((await create(alice, { title: { $gt: '' } })).status).toBe(400);
    // Bracket syntax is not parsed into operator objects, so the filter is simply ignored.
    const ne = await request(app).get('/api/tasks?status[$ne]=Done').set(bearer(alice));
    expect(ne.body.tasks).toHaveLength(4);
    expect((await request(app).get('/api/tasks?status=Done&status=To%20Do').set(bearer(alice))).status).toBe(400);
    expect((await request(app).get('/api/tasks/not-an-id').set(bearer(alice))).status).toBe(400);
    const empty = await request(app).put('/api/tasks/' + '0'.repeat(24)).set(bearer(alice)).send({});
    expect(empty.status).toBe(400);
  });

  it('rejects assignees outside the team', async () => {
    const mallory = await createOutsider();
    const res = await create(alice, { title: 'x', assignee: mallory.id });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ASSIGNEE');
  });

  it('enforces team membership for every operation', async () => {
    const mallory = await createOutsider();
    const id = (await create(alice, { title: 'secret' })).body.task.id;
    expect((await request(app).get('/api/tasks').set(bearer(mallory))).body.tasks).toEqual([]);
    expect((await request(app).get(`/api/tasks/${id}`).set(bearer(mallory))).status).toBe(403);
    expect((await request(app).put(`/api/tasks/${id}`).set(bearer(mallory)).send({ title: 'pwn' })).status).toBe(403);
    expect((await request(app).patch(`/api/tasks/${id}/status`).set(bearer(mallory)).send({ status: 'Done' })).status).toBe(403);
    expect((await request(app).delete(`/api/tasks/${id}`).set(bearer(mallory))).status).toBe(403);
    expect((await create(mallory, { title: 'x' })).status).toBe(403);
  });
});

describe('users and teams APIs', () => {
  it('lists safe user fields and team members', async () => {
    const users = await request(app).get('/api/users').set(bearer(alice));
    expect(users.body.users.map((u: { name: string }) => u.name)).toEqual(['Alice', 'Bob', 'Carol']);
    expect(JSON.stringify(users.body)).not.toMatch(/passwordHash|password/i);
    const teams = await request(app).get('/api/teams').set(bearer(alice));
    const members = await request(app).get(`/api/teams/${teams.body.teams[0].id}/members`).set(bearer(alice));
    expect(members.body.members).toHaveLength(3);
    const mallory = await createOutsider();
    expect((await request(app).get(`/api/teams/${teams.body.teams[0].id}/members`).set(bearer(mallory))).status).toBe(403);
    expect((await request(app).get('/api/users').set(bearer(mallory))).body.users).toHaveLength(1);
  });
});

describe('task notifications', () => {
  it('notifies the assignee on creation but never the actor', async () => {
    await create(alice, { title: 'A', assignee: bob.id });
    await create(alice, { title: 'Mine', assignee: alice.id });
    expect(await notifs(bob.id)).toHaveLength(1);
    expect((await notifs(bob.id))[0]).toMatchObject({ type: 'task_assigned', resourceType: 'task', read: false });
    expect(await notifs(alice.id)).toHaveLength(0);
    expect(await notifs(carol.id)).toHaveLength(0);
  });

  it('notifies only the new assignee on reassignment, not the previous one', async () => {
    const id = (await create(alice, { title: 'A', assignee: bob.id })).body.task.id;
    await Notification.deleteMany({});
    await request(app).put(`/api/tasks/${id}`).set(bearer(alice)).send({ assignee: carol.id });
    expect(await notifs(carol.id)).toMatchObject([{ type: 'task_assigned' }]);
    expect(await notifs(bob.id)).toHaveLength(0);
    expect(await notifs(alice.id)).toHaveLength(0);
  });

  it('notifies creator and assignee (minus actor) on update, completion and deletion, once per user', async () => {
    const id = (await create(alice, { title: 'A', assignee: bob.id })).body.task.id;
    await Notification.deleteMany({});
    await request(app).put(`/api/tasks/${id}`).set(bearer(carol)).send({ title: 'A2' });
    expect((await notifs(alice.id)).map((n) => n.type)).toEqual(['task_updated']);
    expect((await notifs(bob.id)).map((n) => n.type)).toEqual(['task_updated']);
    expect(await notifs(carol.id)).toHaveLength(0);

    await request(app).patch(`/api/tasks/${id}/status`).set(bearer(bob)).send({ status: 'Done' });
    expect((await notifs(alice.id)).map((n) => n.type).sort()).toEqual(['task_completed', 'task_updated']);
    expect((await notifs(bob.id)).map((n) => n.type)).toEqual(['task_updated']);

    await Notification.deleteMany({});
    await request(app).delete(`/api/tasks/${id}`).set(bearer(alice));
    expect((await notifs(bob.id)).map((n) => n.type)).toEqual(['task_deleted']);
    expect(await notifs(alice.id)).toHaveLength(0);

    // Actor is both creator and assignee -> nobody else to notify, and no self-notification.
    await Notification.deleteMany({});
    const self = (await create(alice, { title: 'Solo', assignee: alice.id })).body.task.id;
    await request(app).patch(`/api/tasks/${self}/status`).set(bearer(alice)).send({ status: 'Done' });
    expect(await Notification.countDocuments({})).toBe(0);
    await request(app).patch(`/api/tasks/${self}/status`).set(bearer(bob)).send({ status: 'To Do' });
    expect(await notifs(alice.id)).toHaveLength(1);
  });
});

describe('notification APIs', () => {
  it('lists, counts and marks as read, scoped to the recipient', async () => {
    await create(alice, { title: 'A', assignee: bob.id });
    await create(alice, { title: 'B', assignee: bob.id });
    const list = await request(app).get('/api/notifications').set(bearer(bob));
    expect(list.body.notifications).toHaveLength(2);
    expect((await request(app).get('/api/notifications/unread-count').set(bearer(bob))).body.count).toBe(2);

    const id = list.body.notifications[0].id;
    expect((await request(app).patch(`/api/notifications/${id}/read`).set(bearer(carol))).status).toBe(404);
    expect((await request(app).get('/api/notifications').set(bearer(carol))).body.notifications).toHaveLength(0);
    expect((await request(app).patch(`/api/notifications/${id}/read`).set(bearer(bob))).body.notification.read).toBe(true);
    expect((await request(app).get('/api/notifications/unread-count').set(bearer(bob))).body.count).toBe(1);
    await request(app).patch('/api/notifications/read-all').set(bearer(bob)).expect(200);
    expect((await request(app).get('/api/notifications/unread-count').set(bearer(bob))).body.count).toBe(0);
    expect((await request(app).get('/api/notifications')).status).toBe(401);
  });

  it('prevents duplicate notifications for the same recipient and event', async () => {
    const input = {
      recipients: [bob.id, bob.id], type: 'task_updated' as const, text: 'x', resourceType: 'task' as const,
      resourceId: '0'.repeat(23) + '1', eventId: 'evt-1',
    };
    await notify(input);
    await notify(input);
    expect(await Notification.countDocuments({ recipient: bob.id })).toBe(1);
    await notify({ ...input, eventId: 'evt-2' });
    expect(await Notification.countDocuments({ recipient: bob.id })).toBe(2);
    await expect(Notification.create({ recipient: bob.id, type: 'task_updated', text: 'dup', resourceType: 'task', resourceId: input.resourceId, eventId: 'evt-1' })).rejects.toThrow();
  });
});
