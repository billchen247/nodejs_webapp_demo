import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';
import { getEnv } from '../config/env.js';
import { objectId } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { sendMessage } from '../services/messageService.js';
import { verifyAccessToken } from '../services/tokenService.js';
import { HttpError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import { buildEnvelope, register, sendTo, unregister, closeAll } from './registry.js';

export const MAX_MESSAGE_BYTES = 64 * 1024;
export const AUTH_TIMEOUT_MS = 5000;
export const HEARTBEAT_MS = 30000;

const envelopeSchema = z.object({
  type: z.string().min(1).max(50),
  payload: z.unknown().optional(),
  timestamp: z.string().optional(),
  eventId: z.string().max(100).optional(),
});
const authPayload = z.object({ accessToken: z.string().min(1).max(4096) });
const echoPayload = z.object({ message: z.string().max(1000) });
const chatPayload = z.object({ conversationId: objectId, content: z.string().trim().min(1).max(2000) });

interface Client {
  socket: WebSocket;
  userId?: string;
  alive: boolean;
  authTimer?: NodeJS.Timeout;
  expiryTimer?: NodeJS.Timeout;
}

function reject(socket: Duplex, status: string): void {
  socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  socket.destroy();
}

export function attachWebSocketServer(server: Server, heartbeatMs = HEARTBEAT_MS, authTimeoutMs = AUTH_TIMEOUT_MS) {
  const env = getEnv();
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });
  const clients = new WeakMap<WebSocket, Client>();

  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (path !== '/ws') return reject(socket, '404 Not Found');
    if (req.headers.origin !== env.CLIENT_ORIGIN) return reject(socket, '403 Forbidden');
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  wss.on('connection', (socket: WebSocket) => {
    const client: Client = { socket, alive: true };
    clients.set(socket, client);
    client.authTimer = setTimeout(() => {
      if (!client.userId) socket.close(1008, 'Authentication timeout');
    }, authTimeoutMs);

    socket.on('pong', () => (client.alive = true));
    socket.on('message', (data, isBinary) => {
      void handleMessage(client, data.toString(), isBinary).catch((err: unknown) => {
        logger.error('WebSocket handler failure', { message: (err as Error).message });
        sendTo(socket, buildEnvelope('ERROR', { code: 'INTERNAL_ERROR', message: 'Internal error' }));
      });
    });
    socket.on('close', () => cleanup(client));
    socket.on('error', () => cleanup(client));
  });

  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      const owner = clients.get(socket);
      if (owner && !owner.alive) {
        socket.terminate();
        continue;
      }
      if (owner) owner.alive = false;
      if (socket.readyState === WebSocket.OPEN) socket.ping();
    }
  }, heartbeatMs);

  function cleanup(client: Client) {
    clearTimeout(client.authTimer);
    clearTimeout(client.expiryTimer);
    if (client.userId) unregister(client.userId, client.socket);
    client.userId = undefined;
  }

  async function handleMessage(client: Client, raw: string, isBinary: boolean) {
    const { socket } = client;
    if (isBinary) return void socket.close(1007, 'Binary messages are not supported');
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return void socket.close(1007, 'Malformed JSON');
    }
    const parsed = envelopeSchema.safeParse(json);
    if (!parsed.success) return void socket.close(1007, 'Invalid message structure');
    const { type, payload, eventId } = parsed.data;

    if (!client.userId) {
      if (type !== 'AUTH') return void socket.close(1008, 'Authentication required');
      return authenticate(client, payload);
    }

    switch (type) {
      case 'AUTH':
        return sendTo(socket, buildEnvelope('ERROR', { code: 'ALREADY_AUTHENTICATED', message: 'Already authenticated' }));
      case 'PING':
        return sendTo(socket, buildEnvelope('PONG', {}));
      case 'DEMO_ECHO': {
        const p = echoPayload.safeParse(payload);
        if (!p.success) return sendError(socket, 'INVALID_PAYLOAD', 'message must be a string up to 1000 characters', eventId);
        return sendTo(socket, buildEnvelope('DEMO_ECHO_RESPONSE', { message: p.data.message }));
      }
      case 'CHAT_MESSAGE': {
        const p = chatPayload.safeParse(payload);
        if (!p.success) return sendError(socket, 'INVALID_PAYLOAD', 'conversationId and content (1-2000 chars) are required', eventId);
        try {
          const sent = await sendMessage(client.userId, p.data.conversationId, p.data.content);
          sendTo(
            socket,
            buildEnvelope('ACK', { ackEventId: eventId ?? null, messageId: sent.message.id, conversationId: p.data.conversationId }),
          );
        } catch (err) {
          if (err instanceof HttpError) return sendError(socket, err.code, err.message, eventId);
          throw err;
        }
        return;
      }
      default:
        return sendError(socket, 'UNKNOWN_TYPE', `Unsupported message type: ${type.slice(0, 40)}`, eventId);
    }
  }

  function sendError(socket: WebSocket, code: string, message: string, ackEventId?: string) {
    sendTo(socket, buildEnvelope('ERROR', { code, message, ackEventId: ackEventId ?? null }));
  }

  async function authenticate(client: Client, payload: unknown) {
    const { socket } = client;
    const p = authPayload.safeParse(payload);
    if (!p.success) return void socket.close(1007, 'Invalid AUTH payload');
    let claims;
    try {
      claims = verifyAccessToken(p.data.accessToken);
    } catch {
      sendError(socket, 'AUTH_FAILED', 'Authentication failed');
      return void socket.close(1008, 'Authentication failed');
    }
    if (!(await User.exists({ _id: claims.userId }))) {
      return void socket.close(1008, 'Authentication failed');
    }
    if (socket.readyState !== WebSocket.OPEN) return;
    client.userId = claims.userId;
    clearTimeout(client.authTimer);
    register(claims.userId, socket);
    // Never stay authenticated past the access token's lifetime.
    client.expiryTimer = setTimeout(
      () => socket.close(1008, 'Token expired'),
      Math.max(0, claims.exp * 1000 - Date.now()),
    );
    sendTo(socket, buildEnvelope('AUTH_SUCCESS', { userId: claims.userId, expiresAt: new Date(claims.exp * 1000).toISOString() }));
  }

  return {
    wss,
    close(): Promise<void> {
      clearInterval(heartbeat);
      closeAll(1001, 'Server shutting down');
      for (const s of wss.clients) s.terminate();
      return new Promise((resolve) => wss.close(() => resolve()));
    },
  };
}
