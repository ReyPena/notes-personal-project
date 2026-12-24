import { existsSync } from 'node:fs';
import { join } from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { Config } from './config.ts';
import { handleErrors, notFound } from './errors.ts';
import { bookRoutes } from './routes/books.ts';
import { userRoutes } from './routes/users.ts';
import { createSessions } from './session.ts';

const clientDir = join(import.meta.dirname, '../../client/dist/client/browser');

export function createApp(config: Config) {
  const app = express();
  const sessions = createSessions(config);

  app.set('trust proxy', config.trustProxy);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          // The text and code editors set inline styles; scripts are never inline.
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'"],
          // Would break plain http:// use on a local network.
          upgradeInsecureRequests: null,
        },
      },
    }),
  );

  const api = express.Router();
  api.use(cors({ origin: config.corsOrigins, credentials: true }));
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  api.use(express.json({ limit: '2mb' }));
  api.use(cookieParser());
  api.use(sessions.loadUser);
  api.use(userRoutes(config, sessions));
  api.use(bookRoutes());
  api.use(() => {
    throw notFound('Page');
  });
  app.use('/api', api);

  // Serve the built front end when there is one ("npm run build").
  if (existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.get('/{*path}', (_req, res) => res.sendFile(join(clientDir, 'index.html')));
  }

  app.use(handleErrors);
  return app;
}
