import { randomUUID } from 'node:crypto';
import { WebSocket } from 'ws';
import type { Envelope, ServerMessageType } from '../types/ws.js';

/**
 * In-memory connection registry (single backend instance assumption).
 * Maps userId -> authenticated sockets.
 */
const connections = new Map<string, Set<WebSocket>>();

export function register(userId: string, socket: WebSocket): void {
  let set = connections.get(userId);
  if (!set) connections.set(userId, (set = new Set()));
  set.add(socket);
}

export function unregister(userId: string, socket: WebSocket): void {
  const set = connections.get(userId);
  if (!set) return;
  set.delete(socket);
  if (set.size === 0) connections.delete(userId);
}

export function connectionCount(userId?: string): number {
  if (userId) return connections.get(userId)?.size ?? 0;
  let n = 0;
  for (const s of connections.values()) n += s.size;
  return n;
}

export function buildEnvelope<T>(type: ServerMessageType, payload: T, eventId?: string): Envelope<T> {
  return { type, payload, timestamp: new Date().toISOString(), eventId: eventId ?? randomUUID() };
}

export function sendTo(socket: WebSocket, envelope: Envelope): void {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(envelope));
}

export function sendToUsers(userIds: Iterable<string>, envelope: Envelope): void {
  for (const id of new Set(userIds)) {
    for (const socket of connections.get(id) ?? []) sendTo(socket, envelope);
  }
}

export function closeAll(code: number, reason: string): void {
  for (const set of connections.values()) for (const s of set) s.close(code, reason);
}
