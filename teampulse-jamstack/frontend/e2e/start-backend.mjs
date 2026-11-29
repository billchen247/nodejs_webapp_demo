// Starts an in-memory MongoDB, seeds demo data, then runs the real API on :3000.
// Used only by Playwright's webServer config; never touches a real database.
import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';

const backendDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../backend');
const mongod = await MongoMemoryServer.create({ binary: { version: process.env.MONGOMS_VERSION ?? '7.0.24' } });

const env = {
  ...process.env,
  NODE_ENV: 'test',
  PORT: '3000',
  MONGODB_URI: mongod.getUri('teampulse_e2e'),
  CLIENT_ORIGIN: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'e2e-access-secret-0123456789-abcdefghijklmnop',
  JWT_REFRESH_SECRET: 'e2e-refresh-secret-9876543210-ponmlkjihgfedcba',
  // Short-lived access tokens so the suite exercises refresh + WebSocket re-auth for real.
  ACCESS_TOKEN_EXPIRES_IN: process.env.E2E_ACCESS_TTL ?? '10s',
  REFRESH_TOKEN_EXPIRES_IN: '7d',
};
const tsx = resolve(backendDir, '../node_modules/.bin/tsx');

const seed = spawnSync(tsx, ['src/scripts/seed.ts'], { cwd: backendDir, env, stdio: 'inherit' });
if (seed.status !== 0) {
  await mongod.stop();
  process.exit(1);
}
const api = spawn(tsx, ['src/server.ts'], { cwd: backendDir, env, stdio: 'inherit' });

let stopping = false;
const stop = async () => {
  if (stopping) return;
  stopping = true;
  api.kill('SIGTERM');
  await mongod.stop().catch(() => undefined);
  process.exit(0);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
api.on('exit', stop);
