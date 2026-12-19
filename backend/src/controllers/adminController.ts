import { eq } from 'drizzle-orm';
import type { NextFunction, Response } from 'express';
import { db } from '../../../src/db/index.ts';
import { storefrontSettings } from '../../../src/db/schema.ts';
import type { AuthRequest } from '../middleware/auth.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import {
  createContentNode,
  deleteCampusPoint,
  deleteCategory,
  deleteContentNode,
  deleteProduct,
  listAllCampusPoints,
  listAllCategories,
  listAllContentNodes,
  listAllOrders,
  listAllProducts,
  listAllUsers,
  updateAdminUser,
  updateCashEnabled,
  updateContentNode,
  updateOrderStatus,
  upsertCampusPoint,
  upsertCategory,
  upsertProduct,
} from '../services/adminService.ts';

function getIdParam(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new HttpError(400, 'Invalid record ID.');
  }
  return num;
}

function getBodyObject(req: AuthRequest): Record<string, unknown> {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw new HttpError(400, 'Invalid request payload.');
  }
  return req.body as Record<string, unknown>;
}

export async function getAdminOverviewHandler(
  _req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const [contentNodes, categories, products, points, orders, users, settingsRows] =
      await Promise.all([
        listAllContentNodes(),
        listAllCategories(),
        listAllProducts(),
        listAllCampusPoints(),
        listAllOrders(),
        listAllUsers(),
        db
          .select({ cashEnabled: storefrontSettings.cashEnabled })
          .from(storefrontSettings)
          .where(eq(storefrontSettings.slug, 'home'))
          .limit(1),
      ]);
    res.set('Cache-Control', 'private, no-store');
    res.json({
      contentNodes,
      categories,
      products,
      points,
      orders,
      users,
      cashEnabled: settingsRows[0]?.cashEnabled ?? true,
    });
  } catch (error) {
    next(error);
  }
}

export async function listContentHandler(
  _req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    res.set('Cache-Control', 'private, no-store');
    res.json({ contentNodes: await listAllContentNodes() });
  } catch (error) {
    next(error);
  }
}

export async function createContentHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const node = await createContentNode(getBodyObject(req));
    res.status(201).json({ node });
  } catch (error) {
    next(error);
  }
}

export async function updateContentHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const node = await updateContentNode(getIdParam(req.params.id), getBodyObject(req));
    res.json({ node });
  } catch (error) {
    next(error);
  }
}

export async function deleteContentHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteContentNode(getIdParam(req.params.id));
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function createCategoryHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const category = await upsertCategory(null, getBodyObject(req));
    res.status(201).json({ category });
  } catch (error) {
    next(error);
  }
}

export async function updateCategoryHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const category = await upsertCategory(getIdParam(req.params.id), getBodyObject(req));
    res.json({ category });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategoryHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteCategory(getIdParam(req.params.id));
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function createProductHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const product = await upsertProduct(null, getBodyObject(req));
    res.status(201).json({ product });
  } catch (error) {
    next(error);
  }
}

export async function updateProductHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const product = await upsertProduct(getIdParam(req.params.id), getBodyObject(req));
    res.json({ product });
  } catch (error) {
    next(error);
  }
}

export async function deleteProductHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteProduct(getIdParam(req.params.id));
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function createPointHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const point = await upsertCampusPoint(null, getBodyObject(req));
    res.status(201).json({ point });
  } catch (error) {
    next(error);
  }
}

export async function updatePointHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const point = await upsertCampusPoint(getIdParam(req.params.id), getBodyObject(req));
    res.json({ point });
  } catch (error) {
    next(error);
  }
}

export async function deletePointHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deleteCampusPoint(getIdParam(req.params.id));
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatusHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = getBodyObject(req);
    const updated = await updateOrderStatus(getIdParam(req.params.id), body.status);
    res.json({ order: updated });
  } catch (error) {
    next(error);
  }
}

export async function updateUserHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await updateAdminUser(
      req.dbUser!.id,
      getIdParam(req.params.id),
      getBodyObject(req),
    );
    res.json({ user });
  } catch (error) {
    next(error);
  }
}

export async function updateSettingsHandler(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = getBodyObject(req);
    if (typeof body.cashEnabled !== 'boolean') {
      throw new HttpError(400, 'cashEnabled must be a boolean.');
    }
    res.json(await updateCashEnabled(body.cashEnabled));
  } catch (error) {
    next(error);
  }
}
