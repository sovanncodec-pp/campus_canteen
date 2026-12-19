import { Router } from 'express';
import { adminRouter } from './adminRoutes.ts';
import { authRouter } from './authRoutes.ts';
import { sessionRouter } from './sessionRoutes.ts';
import { storeRouter } from './storeRoutes.ts';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/store', storeRouter);
apiRouter.use('/session', sessionRouter);
apiRouter.use('/admin', adminRouter);
