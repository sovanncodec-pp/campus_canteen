import { Router } from 'express';
import {
  getMeHandler,
  signInHandler,
  signOutHandler,
  signUpHandler,
} from '../controllers/authController.ts';
import { requireAuth } from '../middleware/auth.ts';

export const authRouter = Router();

authRouter.post('/signup', signUpHandler);
authRouter.post('/signin', signInHandler);
authRouter.post('/signout', signOutHandler);
authRouter.get('/me', requireAuth, getMeHandler);
