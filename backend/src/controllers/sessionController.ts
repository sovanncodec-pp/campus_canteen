import type { NextFunction, Response } from 'express';
import type { AuthRequest } from '../middleware/auth.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { AccountType, SessionDTO } from '../models/types.ts';
import { getUserOrders, placeCashOrder } from '../services/orderService.ts';
import {
  getUserCart,
  getUserFavorites,
  setCartItem,
  toggleFavorite,
  updateUserProfile,
} from '../services/userService.ts';

async function buildSessionResponse(user: {
  id: number;
  name: string;
  email: string;
  campusId: string;
  accountType: AccountType;
}): Promise<SessionDTO> {
  const [cart, favorites, orders] = await Promise.all([
    getUserCart(user.id),
    getUserFavorites(user.id),
    getUserOrders(user.id),
  ]);

  return {
    user: {
      name: user.name,
      email: user.email,
      campusId: user.campusId,
      accountType: user.accountType,
    },
    cart,
    favorites,
    orders,
  };
}

export async function getSessionHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.set('Cache-Control', 'private, no-store');
    res.json(await buildSessionResponse(req.dbUser!));
  } catch (error) {
    next(error);
  }
}

export async function updateCartHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = req.dbUser!;
    const productId = Number(req.body?.id);
    const quantity = Number(req.body?.quantity);
    await setCartItem(user.id, productId, quantity);
    res.set('Cache-Control', 'private, no-store');
    res.json(await buildSessionResponse(user));
  } catch (error) {
    next(error);
  }
}

export async function toggleFavoriteHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = req.dbUser!;
    const productId = Number(req.body?.id);
    await toggleFavorite(user.id, productId);
    res.set('Cache-Control', 'private, no-store');
    res.json(await buildSessionResponse(user));
  } catch (error) {
    next(error);
  }
}

export async function updateProfileHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = req.dbUser!;
    const updated = await updateUserProfile(user.id, {
      name: req.body?.name,
      campusId: req.body?.campusId,
    });
    res.set('Cache-Control', 'private, no-store');
    res.json(
      await buildSessionResponse({
        ...user,
        name: updated.name,
        campusId: updated.campusId,
      }),
    );
  } catch (error) {
    next(error);
  }
}

export async function checkoutHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = req.dbUser!;
    if (!req.body || typeof req.body !== 'object') {
      throw new HttpError(400, 'Invalid checkout request.');
    }
    await placeCashOrder({
      userId: user.id,
      accountType: user.accountType,
      mode: req.body.mode,
      locationId: req.body.location,
      payment: req.body.payment,
      idempotencyKey: req.body.key,
      notes: req.body.notes,
    });
    res.set('Cache-Control', 'private, no-store');
    res.json(await buildSessionResponse(user));
  } catch (error) {
    next(error);
  }
}
