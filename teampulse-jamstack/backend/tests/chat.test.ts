import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Message } from '../src/models/Message.js';
import { Notification } from '../src/models/Notification.js';
import { accessTokenWithTtl, app, authedSocket, bearer, connect, createOutsider, loginAs, seed, startServer, type Session } from './helpers.js';

let alice: Session, bob: Session, carol: Session;
let server: Awaited<ReturnType<typeof startServer>>;
beforeAll(async () => {
  server = await startServer({ authTimeoutMs: 400 });
});
afterAll(async () => {
  await server.close();
});
beforeEach(async () => {
  await seed();
  [alice, bob, carol] = await Promise.all([loginAs('alice'), loginAs('bob'), loginAs('carol')]);
});

const direct = (s: Session, userId: string) => request(app).post('/api/conversations/direct').set(bearer(s)).send({ userId });

describe('conversations REST', () => {
  it('creates a direct conversation once per pair, in either direction', async () => {
    const a = await direct(alice, bob.id);
    expect(a.status).toBe(201);
    const b = await direct(bob, alice.id);
    expect(b.status).toBe(200);
    expect(b.body.conversation.id).toBe(a.body.conversation.id);
    expect(a.body.conversation.participants).toHaveLength(2);
    const [x, y] = await Promise.all([direct(alice, carol.id), direct(carol, alice.id)]);
    expect(x.body.conversation.id).toBe(y.body.conversation.id);
  });

  it('rejects self, unknown and outside users', async () => {
    expect((await direct(alice, alice.id)).status).toBe(400);
    expect((await direct(alice, '0'.repeat(24))).status).toBe(404);
    const mallory = await createOutsider();
    expect((await direct(alice, mallory.id)).status).toBe(403);
    expect((await direct(alice, 'bad')).status).toBe(400);
  });

  it('lists the team conversation with its last message', async () => {
    const res = await request(app).get('/api/conversations').set(bearer(alice));
    const team = res.body.conversations.find((c: { type: string }) => c.type === 'team');
    expect(team.lastMessage.content).toBeTruthy();
    expect(team.participants).toHaveLength(3);
  });

  it('only lets participants read history, with pagination', async () => {
    const convs = (await request(app).get('/api/conversations').set(bearer(alice))).body.conversations;
    const teamId = convs[0].id;
    const page1 = await request(app).get(`/api/conversations/${teamId}/messages?limit=3`).set(bearer(alice));
    expect(page1.body.messages).toHaveLength(3);
    expect(page1.body.hasMore).toBe(true);
    const page2 = await request(app).get(`/api/conversations/${teamId}/messages?limit=3&before=${page1.body.nextCursor}`).set(bearer(alice));
    expect(page2.body.messages).toHaveLength(1);
    expect(page2.body.hasMore).toBe(false);

    const dm = (await direct(alice, bob.id)).body.conversation.id;
    expect((await request(app).get(`/api/conversations/${dm}/messages`).set(bearer(carol))).status).toBe(403);
    expect((await request(app).get(`/api/conversations/${dm}/messages`).set(bearer(bob))).status).toBe(200);
    expect((await request(app).get(`/api/conversations/${'0'.repeat(24)}/messages`).set(bearer(bob))).status).toBe(404);
  });
});

describe('WebSocket authentication', () => {
  it('rejects the upgrade for a wrong or missing Origin', async () => {
    for (const origin of ['https://evil.example', '']) {
      const s = connect(server.url, origin);
      const failed = await new Promise<boolean>((resolve) => {
        s.ws.on('unexpected-response', () => resolve(true));
        s.ws.on('error', () => resolve(true));
        s.ws.on('open', () => resolve(false));
      });
      expect(failed).toBe(true);
    }
  });

  it('authenticates with an AUTH message and echoes', async () => {
    const s = await authedSocket(server.url, alice);
    s.send({ type: 'DEMO_ECHO', payload: { message: 'Hello TeamPulse' } });
    const echo = await s.waitFor('DEMO_ECHO_RESPONSE');
    expect(echo.payload).toEqual({ message: 'Hello TeamPulse' });
    expect(echo.eventId).toBeTruthy();
    s.send({ type: 'PING', payload: {} });
    await s.waitFor('PONG');
    s.ws.close();
  });

  it('closes with 1008 for app messages before AUTH', async () => {
    const s = connect(server.url);
    await new Promise<void>((r) => s.ws.on('open', () => r()));
    const closed = s.waitClose();
    s.send({ type: 'DEMO_ECHO', payload: { message: 'hi' } });
    expect((await closed).code).toBe(1008);
  });

  it('closes with 1008 for bad or expired tokens and on auth timeout', async () => {
    for (const token of ['garbage', accessTokenWithTtl(alice.id, -5), bob.refreshToken]) {
      const s = connect(server.url);
      await new Promise<void>((r) => s.ws.on('open', () => r()));
      const closed = s.waitClose();
      s.send({ type: 'AUTH', payload: { accessToken: token } });
      expect((await closed).code).toBe(1008);
    }
    const idle = connect(server.url);
    expect((await idle.waitClose()).code).toBe(1008);
  });

  it('closes with 1007 for malformed JSON and invalid payloads, 1009 for oversized messages', async () => {
    const bad = connect(server.url);
    await new Promise<void>((r) => bad.ws.on('open', () => r()));
    let closed = bad.waitClose();
    bad.ws.send('{not json');
    expect((await closed).code).toBe(1007);

    const invalid = connect(server.url);
    await new Promise<void>((r) => invalid.ws.on('open', () => r()));
    closed = invalid.waitClose();
    invalid.send({ type: 'AUTH', payload: { accessToken: 42 } });
    expect((await closed).code).toBe(1007);

    const big = await authedSocket(server.url, alice);
    closed = big.waitClose();
    big.ws.send(JSON.stringify({ type: 'DEMO_ECHO', payload: { message: 'x'.repeat(70 * 1024) } }));
    expect((await closed).code).toBe(1009);
  });

  it('closes the connection when the access token expires', async () => {
    const short = { ...alice, accessToken: accessTokenWithTtl(alice.id, 1) };
    const s = await authedSocket(server.url, short);
    const closed = await s.waitClose();
    expect(closed).toEqual({ code: 1008, reason: 'Token expired' });
  });
});

describe('WebSocket chat', () => {
  it('persists, ACKs, broadcasts to participants only, and notifies the other participant', async () => {
    const convId = (await direct(alice, bob.id)).body.conversation.id;
    const [sa, sb, sc] = await Promise.all([authedSocket(server.url, alice), authedSocket(server.url, bob), authedSocket(server.url, carol)]);
    sa.send({ type: 'CHAT_MESSAGE', eventId: 'client-1', payload: { conversationId: convId, content: 'Hello Bob!' } });
    const ack = await sa.waitFor('ACK');
    const got = await sb.waitFor('CHAT_MESSAGE');
    const note = await sb.waitFor('NOTIFICATION');

    const saved = await Message.findOne({ conversation: convId });
    expect(saved?.content).toBe('Hello Bob!');
    expect(ack.payload).toMatchObject({ ackEventId: 'client-1', messageId: String(saved?._id) });
    expect(got.payload).toMatchObject({ id: String(saved?._id), content: 'Hello Bob!', sender: { id: alice.id } });
    expect(got.eventId).toBe(`message-${saved?._id}`);
    expect(note.payload).toMatchObject({ type: 'direct_message', resourceId: convId, read: false });
    expect(await Notification.countDocuments({ recipient: alice.id })).toBe(0);
    await new Promise((r) => setTimeout(r, 200));
    expect(sc.messages.some((m) => m.type === 'CHAT_MESSAGE' || m.type === 'NOTIFICATION')).toBe(false);
    [sa, sb, sc].forEach((s) => s.ws.close());
  });

  it('team messages notify everyone except the sender', async () => {
    const teamConv = (await request(app).get('/api/conversations').set(bearer(alice))).body.conversations.find((c: { type: string }) => c.type === 'team').id;
    const [sa, sb] = await Promise.all([authedSocket(server.url, alice), authedSocket(server.url, bob)]);
    sb.send({ type: 'CHAT_MESSAGE', payload: { conversationId: teamConv, content: 'Standup in 5' } });
    await sb.waitFor('ACK');
    expect((await sa.waitFor('NOTIFICATION')).payload['type']).toBe('team_message');
    expect(await Notification.countDocuments({ type: 'team_message' })).toBe(2);
    expect(await Notification.countDocuments({ recipient: bob.id })).toBe(0);
    [sa, sb].forEach((s) => s.ws.close());
  });

  it('refuses messages to conversations the user is not part of, and invalid payloads', async () => {
    const convId = (await direct(alice, bob.id)).body.conversation.id;
    const sc = await authedSocket(server.url, carol);
    sc.send({ type: 'CHAT_MESSAGE', eventId: 'e1', payload: { conversationId: convId, content: 'let me in' } });
    const err = await sc.waitFor('ERROR');
    expect(err.payload).toMatchObject({ code: 'FORBIDDEN', ackEventId: 'e1' });
    sc.send({ type: 'CHAT_MESSAGE', payload: { conversationId: 'nope', content: '' } });
    expect((await sc.waitFor('ERROR')).payload['code']).toBe('INVALID_PAYLOAD');
    expect(await Message.countDocuments({ conversation: convId })).toBe(0);
    sc.ws.close();
  });

  it('broadcasts task events and notifications to team members in real time', async () => {
    const [sb, sc] = await Promise.all([authedSocket(server.url, bob), authedSocket(server.url, carol)]);
    const res = await request(app).post('/api/tasks').set(bearer(alice)).send({ title: 'Live', assignee: bob.id });
    const created = await sb.waitFor('TASK_CREATED');
    expect(created.payload).toMatchObject({ id: res.body.task.id, title: 'Live' });
    expect((await sc.waitFor('TASK_CREATED')).eventId).toBe(created.eventId);
    expect((await sb.waitFor('NOTIFICATION')).payload).toMatchObject({ type: 'task_assigned', resourceId: res.body.task.id });
    await request(app).patch(`/api/tasks/${res.body.task.id}/status`).set(bearer(alice)).send({ status: 'Done' });
    expect((await sc.waitFor('TASK_UPDATED')).payload['status']).toBe('Done');
    await request(app).delete(`/api/tasks/${res.body.task.id}`).set(bearer(alice));
    expect((await sc.waitFor('TASK_DELETED')).payload['id']).toBe(res.body.task.id);
    [sb, sc].forEach((s) => s.ws.close());
  });
});
