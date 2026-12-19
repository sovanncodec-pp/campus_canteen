import express, { type Express } from 'express';
import { errorHandler } from './middleware/errorHandler.ts';
import { apiRouter } from './routes/index.ts';

export function mountBackendApi(app: Express): void {
  app.use(express.json({ limit: '32kb' }));
  app.use('/api', apiRouter);
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });
  app.use(errorHandler);
}

export function createBackendApp(): Express {
  const app = express();
  mountBackendApi(app);
  return app;
}
