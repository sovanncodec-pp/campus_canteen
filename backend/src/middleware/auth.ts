import type { NextFunction, Request, Response } from 'express';
import type { AccountType } from '../models/types.ts';
import { getUserById, verifySessionToken } from '../services/authService.ts';
import { isConfiguredAdminEmail } from '../services/userService.ts';

export interface AuthRequest extends Request {
  dbUser?: {
    id: number;
    email: string;
    name: string;
    campusId: string;
    accountType: AccountType;
  };
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  return token || null;
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Sign in to continue.' });
    return;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
    return;
  }

  try {
    const dbUser = await getUserById(payload.sub);
    if (!dbUser) {
      res.status(401).json({ error: 'Account not found. Please sign in again.' });
      return;
    }
    req.dbUser = dbUser;
    next();
  } catch (error) {
    next(error);
  }
}

export async function requireAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Sign in with an administrator account.' });
    return;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
    return;
  }

  try {
    const dbUser = await getUserById(payload.sub);
    if (!dbUser) {
      res.status(401).json({ error: 'Account not found. Please sign in again.' });
      return;
    }
    if (dbUser.accountType !== 'admin' && !isConfiguredAdminEmail(dbUser.email)) {
      res.status(403).json({ error: 'Administrator access is required for this section.' });
      return;
    }
    req.dbUser = dbUser;
    next();
  } catch (error) {
    next(error);
  }
}
