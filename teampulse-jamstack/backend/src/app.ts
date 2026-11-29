import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { getEnv } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRouter, type RateLimitOptions } from './routes/index.js';
import { logger } from './utils/logger.js';

export function createApp(limits?: Partial<RateLimitOptions>): Express {
  const env = getEnv();
  const app = express();
  const isTest = env.NODE_ENV === 'test';
  const rate: RateLimitOptions = {
    loginMax: limits?.loginMax ?? (isTest ? 10000 : 10),
    refreshMax: limits?.refreshMax ?? (isTest ? 10000 : 60),
  };

  app.disable('x-powered-by');
  if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

  // This service only returns JSON, so the CSP can deny everything.
  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type'],
      credentials: false,
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: '64kb' }));
  app.use((req, res, next) => {
    const started = Date.now();
    res.on('finish', () => {
      // req.path excludes the query string, which keeps stray values out of logs.
      logger.info('request', { method: req.method, path: req.path, status: res.statusCode, ms: Date.now() - started });
    });
    next();
  });

  app.get('/health', (_req, res) => {
    const dbUp = mongoose.connection.readyState === 1;
    res.status(dbUp ? 200 : 503).json({ status: dbUp ? 'ok' : 'degraded', db: dbUp ? 'up' : 'down' });
  });
  app.use('/api', apiRouter(rate));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
