import { connectDb, disconnectDb } from './config/db.js';
import { getEnv } from './config/env.js';
import { buildHttpServer } from './serverFactory.js';
import { logger } from './utils/logger.js';

async function main() {
  const env = getEnv(); // fails fast on missing or weak configuration
  await connectDb(env.MONGODB_URI);
  const { httpServer, ws } = buildHttpServer();
  httpServer.listen(env.PORT, () => logger.info('TeamPulse API listening', { port: env.PORT }));

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info('Shutting down', { signal });
    const force = setTimeout(() => process.exit(1), 10000);
    force.unref();
    await ws.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await disconnectDb();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((err: unknown) => {
  console.error((err as Error).message);
  process.exit(1);
});
