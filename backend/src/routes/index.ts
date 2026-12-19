import { Router } from 'express';
import { sessionRouter } from './sessionRoutes.ts';
import { storeRouter } from './storeRoutes.ts';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true });
});

apiRouter.use('/store', storeRouter);
apiRouter.use('/session', sessionRouter);
