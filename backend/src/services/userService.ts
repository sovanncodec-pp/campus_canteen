import { and, eq } from 'drizzle-orm';
import { db } from '../../../src/db/index.ts';
import { cartItems, favorites, products, users } from '../../../src/db/schema.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { AccountType } from '../models/types.ts';

const DEFAULT_ADMIN_EMAIL = 'sovanncodec@gmail.com';

export function isConfiguredAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  if (normalized === DEFAULT_ADMIN_EMAIL) return true;
  const raw = process.env['ADMIN_EMAILS'] ?? '';
  if (!raw.trim()) return false;
  return raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized);
}

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  name?: string;
}) {
  try {
    const cleanEmail = params.email.trim().toLowerCase();
    const cleanName = (params.name?.trim() || cleanEmail.split('@')[0] || 'Campus Member').slice(0, 80);
    const shouldBeAdmin = isConfiguredAdminEmail(cleanEmail);

    const [row] = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: cleanEmail,
        name: cleanName,
        accountType: shouldBeAdmin ? 'admin' : 'guest',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
          ...(shouldBeAdmin ? { accountType: 'admin' } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();

    if (row.suspended) {
      throw new HttpError(403, 'This account is currently suspended.');
    }

    return {
      ...row,
      accountType: row.accountType as AccountType,
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateUserProfile(
  userId: number,
  input: { name?: string; campusId?: string },
) {
  try {
    const updates: { name?: string; campusId?: string; updatedAt: Date } = {
      updatedAt: new Date(),
    };
    if (typeof input.name === 'string') {
      const trimmed = input.name.trim();
      if (!trimmed || trimmed.length > 80) {
        throw new HttpError(400, 'Enter a name between 1 and 80 characters.');
      }
      updates.name = trimmed;
    }
    if (typeof input.campusId === 'string') {
      const trimmed = input.campusId.trim();
      if (trimmed.length > 40) {
        throw new HttpError(400, 'Campus ID must be 40 characters or fewer.');
      }
      updates.campusId = trimmed;
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();

    return updated;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to update user profile:', error);
    throw new Error('Could not save your profile. Please try again later.', { cause: error });
  }
}

export async function getUserCart(userId: number): Promise<Array<{ id: number; quantity: number }>> {
  try {
    const rows = await db
      .select({
        id: cartItems.productId,
        quantity: cartItems.quantity,
      })
      .from(cartItems)
      .where(eq(cartItems.userId, userId));
    return rows;
  } catch (error) {
    console.error('Failed to fetch cart:', error);
    throw new Error('Could not load your cart. Please try again later.', { cause: error });
  }
}

export async function setCartItem(userId: number, productId: number, quantity: number): Promise<void> {
  try {
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new HttpError(400, 'Select a menu item.');
    }
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 20) {
      throw new HttpError(400, 'Choose a quantity from 0 to 20.');
    }

    if (quantity === 0) {
      await db
        .delete(cartItems)
        .where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
      return;
    }

    const [product] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.active, true)))
      .limit(1);

    if (!product) {
      throw new HttpError(404, 'That menu item is no longer available.');
    }

    await db
      .insert(cartItems)
      .values({ userId, productId, quantity })
      .onConflictDoUpdate({
        target: [cartItems.userId, cartItems.productId],
        set: { quantity, updatedAt: new Date() },
      });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to update cart item:', error);
    throw new Error('Could not update your cart. Please try again later.', { cause: error });
  }
}

export async function getUserFavorites(userId: number): Promise<number[]> {
  try {
    const rows = await db
      .select({ productId: favorites.productId })
      .from(favorites)
      .where(eq(favorites.userId, userId));
    return rows.map((row) => row.productId);
  } catch (error) {
    console.error('Failed to fetch favorites:', error);
    throw new Error('Could not load favorites. Please try again later.', { cause: error });
  }
}

export async function toggleFavorite(userId: number, productId: number): Promise<void> {
  try {
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new HttpError(400, 'Select a menu item.');
    }

    const [existing] = await db
      .select({ id: favorites.id })
      .from(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.productId, productId)))
      .limit(1);

    if (existing) {
      await db.delete(favorites).where(eq(favorites.id, existing.id));
      return;
    }

    const [product] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.active, true)))
      .limit(1);

    if (!product) {
      throw new HttpError(404, 'That menu item is no longer available.');
    }

    await db.insert(favorites).values({ userId, productId }).onConflictDoNothing();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to toggle favorite:', error);
    throw new Error('Could not update favorites. Please try again later.', { cause: error });
  }
}
