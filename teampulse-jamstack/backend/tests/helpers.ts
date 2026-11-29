import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import WebSocket from 'ws';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { seedDatabase, DEMO_PASSWORD } from '../src/scripts/seedData.js';
import { buildHttpServer } from '../src/serverFactory.js';
import { ACCESS_AUDIENCE, ISSUER } from '../src/services/tokenService.js';

export const app = createApp();
export { DEMO_PASSWORD };

export async function seed() {
  return seedDatabase();
}

export interface Session {
  id: string;
  accessToken: string;
  refreshToken: string;
}

export async function loginAs(name: 'alice' | 'bob' | 'carol'): Promise<Session> {
  const res = await request(app).post('/api/auth/login').send({ email: `${name}@demo.com`, password: DEMO_PASSWORD });
  if (res.status !== 200) throw new Error(`login failed: ${res.status}`);
  return { id: res.body.user.id, accessToken: res.body.accessToken, refreshToken: res.body.refreshToken };
}

export const bearer = (s: Session) => ({ Authorization: `Bearer ${s.accessToken}` });

export async function createOutsider(): Promise<Session> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 4);
  await User.create({ name: 'Mallory', email: 'mallory@demo.com', passwordHash });
  const res = await request(app).post('/api/auth/login').send({ email: 'mallory@demo.com', password: DEMO_PASSWORD });
  return { id: res.body.user.id, accessToken: res.body.accessToken, refreshToken: res.body.refreshToken };
}

/** Signs an access token with a custom lifetime (negative = already expired). */
export function accessTokenWithTtl(userId: string, ttlSeconds: number): string {
  return jwt.sign({ typ: 'access' }, process.env['JWT_ACCESS_SECRET'] as string, {
    algorithm: 'HS256',
    subject: userId,
    issuer: ISSUER,
    audience: ACCESS_AUDIENCE,
    jwtid: randomUUID(),
    expiresIn: ttlSeconds,
  });
}

export async function startServer(opts?: { heartbeatMs?: number; authTimeoutMs?: number }) {
  const { httpServer, ws } = buildHttpServer(opts);
  await new Promise<void>((r) => httpServer.listen(0, r));
  const port = (httpServer.address() as AddressInfo).port;
  return {
    port,
    url: `ws://127.0.0.1:${port}/ws`,
    async close() {
      await ws.close();
      await new Promise<void>((r) => httpServer.close(() => r()));
    },
  };
}

export interface TestSocket {
  ws: WebSocket;
  messages: { type: string; payload: Record<string, unknown>; eventId: string }[];
  waitFor(type: string, timeoutMs?: number): Promise<{ type: string; payload: Record<string, any>; eventId: string }>;
  waitClose(): Promise<{ code: number; reason: string }>;
  send(obj: unknown): void;
}

export function connect(url: string, origin = 'http://localhost:5173'): TestSocket {
  const ws = new WebSocket(url, origin ? { origin } : {});
  const messages: TestSocket['messages'] = [];
  const waiters: { type: string; resolve: (m: TestSocket['messages'][number]) => void }[] = [];
  ws.on('message', (d) => {
    const m = JSON.parse(d.toString());
    const i = waiters.findIndex((w) => w.type === m.type);
    if (i >= 0) {
      const [w] = waiters.splice(i, 1);
      w?.resolve(m);
    } else {
      messages.push(m);
    }
  });
  return {
    ws,
    messages,
    send: (o) => ws.send(JSON.stringify(o)),
    waitFor: (type, timeoutMs = 4000) =>
      new Promise((resolve, reject) => {
        const existing = messages.findIndex((m) => m.type === type);
        if (existing >= 0) return resolve(messages.splice(existing, 1)[0] as never);
        const t = setTimeout(() => reject(new Error(`timeout waiting for ${type}`)), timeoutMs);
        waiters.push({ type, resolve: (m) => (clearTimeout(t), resolve(m as never)) });
      }),
    waitClose: () =>
      new Promise((resolve) => ws.on('close', (code, reason) => resolve({ code, reason: reason.toString() }))),
  };
}

export async function authedSocket(url: string, session: Session) {
  const s = connect(url);
  await new Promise<void>((r) => s.ws.on('open', () => r()));
  s.send({ type: 'AUTH', payload: { accessToken: session.accessToken } });
  await s.waitFor('AUTH_SUCCESS');
  return s;
}
