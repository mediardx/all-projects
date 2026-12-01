import cookieParser from 'cookie-parser';
import express from 'express';
import type { ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import type { Database } from './db.js';
import { authRouter } from './modules/auth/routes.js';

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error.status === 400 || error.status === 413) {
    res.status(error.status).json({ message: 'The request could not be read. Check your details and try again.' });
    return;
  }

  console.error('API request failed:', error instanceof Error ? error.name : 'Unknown error');
  res.status(500).json({ message: 'Kindred is temporarily unavailable. Please try again in a moment.' });
};

export function createApp(database: Database) {
  const app = express();
  app.disable('x-powered-by');
  if (config.TRUST_PROXY) app.set('trust proxy', 1);

  app.use(helmet({ strictTransportSecurity: config.COOKIE_SECURE ? undefined : false }));
  app.get('/api/health', async (_req, res) => {
    try {
      await database.db.command({ ping: 1 });
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });

  app.use('/api/v1/auth', express.json({ limit: '8kb' }), cookieParser(), authRouter(database));
  app.use((_req, res) => res.status(404).json({ message: 'This endpoint could not be found.' }));
  app.use(errorHandler);
  return app;
}
