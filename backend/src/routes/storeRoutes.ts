import { Router } from 'express';
import { getStoreHandler } from '../controllers/storeController.ts';

export const storeRouter = Router();

storeRouter.get('/', getStoreHandler);
