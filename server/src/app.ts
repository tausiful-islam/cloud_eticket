import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config } from './config.js';
import { apiRouter, healthRouter } from './routes/index.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler, notFoundApi } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind an ALB
  app.use(requestLogger);
  app.use(express.json({ limit: '10kb' }));

  app.use(healthRouter);
  app.use('/api', apiRouter, notFoundApi);

  // Single-service deployment: serve the built React app from Express.
  const indexHtml = path.join(config.clientDist, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(config.clientDist, { index: false, maxAge: '1h' }));
    app.get(/^\/(?!api\/|health).*/, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  }

  app.use(errorHandler);
  return app;
}
