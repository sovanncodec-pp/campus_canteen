import { Router } from 'express';
import {
  checkoutHandler,
  getSessionHandler,
  toggleFavoriteHandler,
  updateCartHandler,
  updateProfileHandler,
} from '../controllers/sessionController.ts';
import { requireAuth } from '../middleware/auth.ts';

export const sessionRouter = Router();

sessionRouter.use(requireAuth);
sessionRouter.get('/', getSessionHandler);
sessionRouter.post('/cart', updateCartHandler);
sessionRouter.post('/favorite', toggleFavoriteHandler);
sessionRouter.patch('/profile', updateProfileHandler);
sessionRouter.post('/checkout', checkoutHandler);
