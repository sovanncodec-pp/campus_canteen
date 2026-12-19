import type { NextFunction, Request, Response } from 'express';
import type { AuthRequest } from '../middleware/auth.ts';
import { signInUser, signUpUser } from '../services/authService.ts';

export async function signUpHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await signUpUser({
      name: req.body?.name,
      email: req.body?.email,
      password: req.body?.password,
      campusId: req.body?.campusId,
    });
    res.set('Cache-Control', 'private, no-store');
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function signInHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await signInUser({
      email: req.body?.email,
      password: req.body?.password,
    });
    res.set('Cache-Control', 'private, no-store');
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export function signOutHandler(_req: Request, res: Response): void {
  res.set('Cache-Control', 'private, no-store');
  res.json({ ok: true });
}

export function getMeHandler(req: AuthRequest, res: Response): void {
  res.set('Cache-Control', 'private, no-store');
  res.json({ user: req.dbUser! });
}
