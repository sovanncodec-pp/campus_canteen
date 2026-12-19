import type { NextFunction, Request, Response } from 'express';
import { getPublicStoreData } from '../services/storeService.ts';

export async function getStoreHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await getPublicStoreData();
    res.set('Cache-Control', 'public, max-age=30');
    res.json(data);
  } catch (error) {
    next(error);
  }
}
