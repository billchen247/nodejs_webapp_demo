import { createServer, type Server } from 'node:http';
import { createApp } from './app.js';
import { attachWebSocketServer } from './websocket/server.js';

/** Builds the HTTP server with the WebSocket server attached (shared by server.ts and tests). */
export function buildHttpServer(opts?: { heartbeatMs?: number; authTimeoutMs?: number }) {
  const httpServer: Server = createServer(createApp());
  const ws = attachWebSocketServer(httpServer, opts?.heartbeatMs, opts?.authTimeoutMs);
  return { httpServer, ws };
}
