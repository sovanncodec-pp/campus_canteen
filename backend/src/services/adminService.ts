import { asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../../../src/db/index.ts';
import {
  campusPoints,
  contentNodes,
  menuCategories,
  orderItems,
  orders,
  products,
  storefrontSettings,
  users,
} from '../../../src/db/schema.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type {
  AccountType,
  AdminOrderDTO,
  AdminUserDTO,
  CampusPointDTO,
  CategoryDTO,
  ContentNodeDTO,
  ContentNodeType,
  FulfillmentMode,
  ProductDTO,
} from '../models/types.ts';

const VALID_NODE_TYPES: ContentNodeType[] = ['page', 'section', 'field', 'item'];
const VALID_ACCOUNT_TYPES: AccountType[] = [
  'guest',
  'student',
  'lecturer',
  'security',
  'staff',
  'admin',
];
const VALID_MODES: FulfillmentMode[] = ['pickup', 'delivery'];
const ORDER_TRANSITIONS: Record<string, string[]> = {
  placed: ['confirmed', 'preparing', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out for delivery', 'completed', 'cancelled'],
  'out for delivery': ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

function sanitizeOptionalText(value: unknown, maxLen: number): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') throw new HttpError(400, 'Invalid text value.');
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLen) {
    throw new HttpError(400, `Text must be ${maxLen} characters or fewer.`);
  }
  return trimmed;
}

function sanitizeRequiredText(value: unknown, label: string, maxLen: number): string {
  if (typeof value !== 'string') {
    throw new HttpError(400, `${label} is required.`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new HttpError(400, `${label} is required.`);
  }
  if (trimmed.length > maxLen) {
    throw new HttpError(400, `${label} must be ${maxLen} characters or fewer.`);
  }
  return trimmed;
}

function sanitizeUrl(value: unknown, label: string): string | null {
  const cleaned = sanitizeOptionalText(value, 500);
  if (!cleaned) return null;
  if (cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return cleaned;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return cleaned;
    }
  } catch {
    // fall through to error
  }
  throw new HttpError(400, `${label} must start with /, http://, or https://.`);
}

function sanitizeSlug(value: unknown, label: string): string {
  const raw = sanitizeRequiredText(value, label, 80).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(raw)) {
    throw new HttpError(400, `${label} must use lowercase letters, numbers, and hyphens.`);
  }
  return raw;
}

function sanitizeNodeKey(value: unknown): string {
  const raw = sanitizeRequiredText(value, 'Node key', 120).toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(raw)) {
    throw new HttpError(
      400,
      'Node key must start with a letter/number and contain only lowercase letters, numbers, dots, underscores, or hyphens.',
    );
  }
  return raw;
}

function sanitizeInt(value: unknown, label: string, min = 0, max = 100000): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new HttpError(400, `${label} must be a whole number between ${min} and ${max}.`);
  }
  return num;
}

function sanitizeOptionalInt(
  value: unknown,
  label: string,
  min = 0,
  max = 100000,
): number | null {
  if (value === null || value === undefined || value === '') return null;
  return sanitizeInt(value, label, min, max);
}

function mapContentNode(row: typeof contentNodes.$inferSelect): ContentNodeDTO {
  return {
    id: row.id,
    parentId: row.parentId,
    pageSlug: row.pageSlug,
    nodeKey: row.nodeKey,
    nodeType: row.nodeType as ContentNodeType,
    label: row.label,
    titleEn: row.titleEn,
    titleKm: row.titleKm,
    bodyEn: row.bodyEn,
    bodyKm: row.bodyKm,
    imageUrl: row.imageUrl,
    linkUrl: row.linkUrl,
    meta: (row.meta ?? {}) as Record<string, unknown>,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? (error as { code?: unknown }).code : undefined;
  const causeCode =
    'cause' in error && error.cause && typeof error.cause === 'object' && 'code' in error.cause
      ? (error.cause as { code?: unknown }).code
      : undefined;
  return code === '23505' || causeCode === '23505';
}

// ---------- HIERARCHICAL CONTENT NODES ----------

export async function listAllContentNodes(): Promise<ContentNodeDTO[]> {
  try {
    const rows = await db
      .select()
      .from(contentNodes)
      .orderBy(asc(contentNodes.sortOrder), asc(contentNodes.id));
    return rows.map(mapContentNode);
  } catch (error) {
    console.error('Failed to list content nodes:', error);
    throw new Error('Could not load content hierarchy.', { cause: error });
  }
}

export async function createContentNode(input: Record<string, unknown>): Promise<ContentNodeDTO> {
  const parentId =
    input.parentId === null || input.parentId === undefined || input.parentId === ''
      ? null
      : sanitizeInt(input.parentId, 'Parent node', 1, 2147483647);
  const pageSlug = sanitizeSlug(input.pageSlug, 'Page slug');
  const nodeKey = sanitizeNodeKey(input.nodeKey);
  const nodeType = typeof input.nodeType === 'string' ? input.nodeType : 'field';
  if (!VALID_NODE_TYPES.includes(nodeType as ContentNodeType)) {
    throw new HttpError(400, 'Select a valid node type (page, section, field, or item).');
  }

  const label = sanitizeRequiredText(input.label, 'Label', 120);
  const titleEn = sanitizeOptionalText(input.titleEn, 500);
  const titleKm = sanitizeOptionalText(input.titleKm, 500);
  const bodyEn = sanitizeOptionalText(input.bodyEn, 2000);
  const bodyKm = sanitizeOptionalText(input.bodyKm, 2000);
  const imageUrl = sanitizeUrl(input.imageUrl, 'Image URL');
  const linkUrl = sanitizeUrl(input.linkUrl, 'Link URL');
  const sortOrder = input.sortOrder === undefined ? 0 : sanitizeInt(input.sortOrder, 'Sort order', 0, 9999);
  const isActive = typeof input.isActive === 'boolean' ? input.isActive : true;

  try {
    if (parentId !== null) {
      const [parent] = await db
        .select({ id: contentNodes.id })
        .from(contentNodes)
        .where(eq(contentNodes.id, parentId))
        .limit(1);
      if (!parent) {
        throw new HttpError(404, 'Parent node does not exist.');
      }
    }

    const [created] = await db
      .insert(contentNodes)
      .values({
        parentId,
        pageSlug,
        nodeKey,
        nodeType,
        label,
        titleEn,
        titleKm,
        bodyEn,
        bodyKm,
        imageUrl,
        linkUrl,
        meta: {},
        sortOrder,
        isActive,
        updatedAt: new Date(),
      })
      .returning();

    return mapContentNode(created);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (isPgUniqueViolation(error)) {
      throw new HttpError(409, 'A content node with that key already exists.');
    }
    console.error('Failed to create content node:', error);
    throw new Error('Could not create content node.', { cause: error });
  }
}

export async function updateContentNode(
  id: number,
  input: Record<string, unknown>,
): Promise<ContentNodeDTO> {
  const nodeId = sanitizeInt(id, 'Node ID', 1, 2147483647);

  try {
    const allRows = await db.select().from(contentNodes);
    const existing = allRows.find((r) => r.id === nodeId);
    if (!existing) {
      throw new HttpError(404, 'Content node not found.');
    }

    let nextParentId = existing.parentId;
    if ('parentId' in input) {
      if (input.parentId === null || input.parentId === undefined || input.parentId === '') {
        nextParentId = null;
      } else {
        const candidate = sanitizeInt(input.parentId, 'Parent node', 1, 2147483647);
        if (candidate === nodeId) {
          throw new HttpError(400, 'A node cannot be its own parent.');
        }
        const byId = new Map(allRows.map((r) => [r.id, r]));
        if (!byId.has(candidate)) {
          throw new HttpError(404, 'Selected parent node does not exist.');
        }
        // Prevent cycles: walk up from candidate to ensure nodeId is not an ancestor
        let cursor: number | null = candidate;
        const seen = new Set<number>();
        while (cursor !== null && !seen.has(cursor)) {
          if (cursor === nodeId) {
            throw new HttpError(400, 'Cannot move a node inside one of its own descendants.');
          }
          seen.add(cursor);
          cursor = byId.get(cursor)?.parentId ?? null;
        }
        nextParentId = candidate;
      }
    }

    const updates: Partial<typeof contentNodes.$inferInsert> = {
      parentId: nextParentId,
      updatedAt: new Date(),
    };

    if ('pageSlug' in input) updates.pageSlug = sanitizeSlug(input.pageSlug, 'Page slug');
    if ('nodeKey' in input) updates.nodeKey = sanitizeNodeKey(input.nodeKey);
    if ('nodeType' in input) {
      const nt = typeof input.nodeType === 'string' ? input.nodeType : '';
      if (!VALID_NODE_TYPES.includes(nt as ContentNodeType)) {
        throw new HttpError(400, 'Invalid node type.');
      }
      updates.nodeType = nt;
    }
    if ('label' in input) updates.label = sanitizeRequiredText(input.label, 'Label', 120);
    if ('titleEn' in input) updates.titleEn = sanitizeOptionalText(input.titleEn, 500);
    if ('titleKm' in input) updates.titleKm = sanitizeOptionalText(input.titleKm, 500);
    if ('bodyEn' in input) updates.bodyEn = sanitizeOptionalText(input.bodyEn, 2000);
    if ('bodyKm' in input) updates.bodyKm = sanitizeOptionalText(input.bodyKm, 2000);
    if ('imageUrl' in input) updates.imageUrl = sanitizeUrl(input.imageUrl, 'Image URL');
    if ('linkUrl' in input) updates.linkUrl = sanitizeUrl(input.linkUrl, 'Link URL');
    if ('sortOrder' in input) {
      updates.sortOrder = sanitizeInt(input.sortOrder, 'Sort order', 0, 9999);
    }
    if ('isActive' in input && typeof input.isActive === 'boolean') {
      updates.isActive = input.isActive;
    }

    const [updated] = await db
      .update(contentNodes)
      .set(updates)
      .where(eq(contentNodes.id, nodeId))
      .returning();

    // Sync hero URL / promo fields back to storefront_settings if matching node is edited
    if (updated.nodeKey === 'home.hero' && updated.imageUrl) {
      await db
        .update(storefrontSettings)
        .set({ heroUrl: updated.imageUrl, updatedAt: new Date() })
        .where(eq(storefrontSettings.slug, 'home'));
    } else if (updated.nodeKey === 'global.brand' && updated.titleEn) {
      await db
        .update(storefrontSettings)
        .set({ brand: updated.titleEn, updatedAt: new Date() })
        .where(eq(storefrontSettings.slug, 'home'));
    } else if (updated.nodeKey === 'home.promo.title') {
      await db
        .update(storefrontSettings)
        .set({ promotionTitle: updated.titleEn, updatedAt: new Date() })
        .where(eq(storefrontSettings.slug, 'home'));
    } else if (updated.nodeKey === 'home.promo.body') {
      await db
        .update(storefrontSettings)
        .set({ promotionText: updated.bodyEn, updatedAt: new Date() })
        .where(eq(storefrontSettings.slug, 'home'));
    }

    return mapContentNode(updated);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (isPgUniqueViolation(error)) {
      throw new HttpError(409, 'A content node with that key already exists.');
    }
    console.error('Failed to update content node:', error);
    throw new Error('Could not save content node.', { cause: error });
  }
}

export async function deleteContentNode(id: number): Promise<void> {
  const nodeId = sanitizeInt(id, 'Node ID', 1, 2147483647);
  try {
    const deleted = await db
      .delete(contentNodes)
      .where(eq(contentNodes.id, nodeId))
      .returning({ id: contentNodes.id });
    if (!deleted.length) {
      throw new HttpError(404, 'Content node not found.');
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to delete content node:', error);
    throw new Error('Could not delete content node.', { cause: error });
  }
}

// ---------- CATEGORIES ----------

export async function listAllCategories(): Promise<CategoryDTO[]> {
  try {
    return await db
      .select()
      .from(menuCategories)
      .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.id));
  } catch (error) {
    console.error('Failed to list categories:', error);
    throw new Error('Could not load categories.', { cause: error });
  }
}

export async function upsertCategory(
  id: number | null,
  input: Record<string, unknown>,
): Promise<CategoryDTO> {
  const slug = sanitizeSlug(input.slug, 'Category slug');
  const name = sanitizeRequiredText(input.name, 'Category name', 80);
  const khmer = sanitizeOptionalText(input.khmer, 120);
  const icon = sanitizeRequiredText(input.icon ?? 'bowl', 'Icon', 32);
  const sortOrder = input.sortOrder === undefined ? 0 : sanitizeInt(input.sortOrder, 'Sort order', 0, 999);
  const active = typeof input.active === 'boolean' ? input.active : true;

  try {
    if (id === null) {
      const [created] = await db
        .insert(menuCategories)
        .values({ slug, name, khmer, icon, sortOrder, active })
        .returning();
      return created;
    }
    const catId = sanitizeInt(id, 'Category ID', 1, 2147483647);
    const [updated] = await db
      .update(menuCategories)
      .set({ slug, name, khmer, icon, sortOrder, active })
      .where(eq(menuCategories.id, catId))
      .returning();
    if (!updated) throw new HttpError(404, 'Category not found.');
    return updated;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (isPgUniqueViolation(error)) {
      throw new HttpError(409, 'A category with that slug already exists.');
    }
    console.error('Failed to save category:', error);
    throw new Error('Could not save category.', { cause: error });
  }
}

export async function deleteCategory(id: number): Promise<void> {
  const catId = sanitizeInt(id, 'Category ID', 1, 2147483647);
  try {
    const linked = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.categoryId, catId))
      .limit(1);
    if (linked.length) {
      throw new HttpError(409, 'Move or delete products in this category first.');
    }
    const deleted = await db
      .delete(menuCategories)
      .where(eq(menuCategories.id, catId))
      .returning({ id: menuCategories.id });
    if (!deleted.length) throw new HttpError(404, 'Category not found.');
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to delete category:', error);
    throw new Error('Could not delete category.', { cause: error });
  }
}

// ---------- PRODUCTS ----------

export async function listAllProducts(): Promise<ProductDTO[]> {
  try {
    return await db
      .select()
      .from(products)
      .orderBy(asc(products.sortOrder), asc(products.id));
  } catch (error) {
    console.error('Failed to list products:', error);
    throw new Error('Could not load products.', { cause: error });
  }
}

export async function upsertProduct(
  id: number | null,
  input: Record<string, unknown>,
): Promise<ProductDTO> {
  const slug = sanitizeSlug(input.slug, 'Product slug');
  const categoryId = sanitizeInt(input.categoryId, 'Category', 1, 2147483647);
  const name = sanitizeRequiredText(input.name, 'Product name', 120);
  const khmer = sanitizeOptionalText(input.khmer, 160);
  const imageUrl = sanitizeUrl(input.imageUrl, 'Image URL');
  const description = sanitizeRequiredText(input.description, 'Description', 1000);
  const descriptionKhmer = sanitizeOptionalText(input.descriptionKhmer, 1000);
  const ingredients = sanitizeOptionalText(input.ingredients, 500);
  const allergens = sanitizeOptionalText(input.allergens, 200);
  const priceCents = sanitizeInt(input.priceCents, 'Guest price (cents)', 0, 100000);
  const studentCents = sanitizeOptionalInt(input.studentCents, 'Student price (cents)');
  const lecturerCents = sanitizeOptionalInt(input.lecturerCents, 'Lecturer price (cents)');
  const securityCents = sanitizeOptionalInt(input.securityCents, 'Security price (cents)');
  const staffCents = sanitizeOptionalInt(input.staffCents, 'Staff price (cents)');
  const minutes = sanitizeInt(input.minutes, 'Prep minutes', 1, 180);
  const rating =
    input.rating === null || input.rating === undefined || input.rating === ''
      ? null
      : Math.max(0, Math.min(5, Number(input.rating)));
  if (rating !== null && Number.isNaN(rating)) {
    throw new HttpError(400, 'Rating must be between 0 and 5.');
  }
  const badge = sanitizeOptionalText(input.badge, 40);
  const sortOrder = input.sortOrder === undefined ? 0 : sanitizeInt(input.sortOrder, 'Sort order', 0, 999);
  const featured = typeof input.featured === 'boolean' ? input.featured : false;
  const active = typeof input.active === 'boolean' ? input.active : true;

  try {
    const [cat] = await db
      .select({ id: menuCategories.id })
      .from(menuCategories)
      .where(eq(menuCategories.id, categoryId))
      .limit(1);
    if (!cat) throw new HttpError(404, 'Selected category does not exist.');

    const payload = {
      slug,
      sortOrder,
      categoryId,
      name,
      khmer,
      imageUrl,
      description,
      descriptionKhmer,
      ingredients,
      allergens,
      priceCents,
      studentCents,
      lecturerCents,
      securityCents,
      staffCents,
      minutes,
      rating,
      badge,
      featured,
      active,
    };

    if (id === null) {
      const [created] = await db.insert(products).values(payload).returning();
      return created;
    }
    const prodId = sanitizeInt(id, 'Product ID', 1, 2147483647);
    const [updated] = await db
      .update(products)
      .set(payload)
      .where(eq(products.id, prodId))
      .returning();
    if (!updated) throw new HttpError(404, 'Product not found.');
    return updated;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (isPgUniqueViolation(error)) {
      throw new HttpError(409, 'A product with that slug already exists.');
    }
    console.error('Failed to save product:', error);
    throw new Error('Could not save product.', { cause: error });
  }
}

export async function deleteProduct(id: number): Promise<void> {
  const prodId = sanitizeInt(id, 'Product ID', 1, 2147483647);
  try {
    const ordered = await db
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(eq(orderItems.productId, prodId))
      .limit(1);
    if (ordered.length) {
      // Soft-deactivate products referenced by historical orders
      await db.update(products).set({ active: false }).where(eq(products.id, prodId));
      return;
    }
    const deleted = await db
      .delete(products)
      .where(eq(products.id, prodId))
      .returning({ id: products.id });
    if (!deleted.length) throw new HttpError(404, 'Product not found.');
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to delete product:', error);
    throw new Error('Could not delete product.', { cause: error });
  }
}

// ---------- CAMPUS POINTS ----------

export async function listAllCampusPoints(): Promise<CampusPointDTO[]> {
  try {
    const rows = await db.select().from(campusPoints).orderBy(asc(campusPoints.id));
    return rows.map((p) => ({
      ...p,
      mode: p.mode as FulfillmentMode,
    }));
  } catch (error) {
    console.error('Failed to list campus points:', error);
    throw new Error('Could not load campus points.', { cause: error });
  }
}

export async function upsertCampusPoint(
  id: number | null,
  input: Record<string, unknown>,
): Promise<CampusPointDTO> {
  const slug = sanitizeSlug(input.slug, 'Location slug');
  const name = sanitizeRequiredText(input.name, 'Location name', 120);
  const khmer = sanitizeOptionalText(input.khmer, 160);
  const mode = typeof input.mode === 'string' ? input.mode : '';
  if (!VALID_MODES.includes(mode as FulfillmentMode)) {
    throw new HttpError(400, 'Mode must be pickup or delivery.');
  }
  const feeCents = input.feeCents === undefined ? 0 : sanitizeInt(input.feeCents, 'Fee (cents)', 0, 10000);
  const active = typeof input.active === 'boolean' ? input.active : true;

  try {
    if (id === null) {
      const [created] = await db
        .insert(campusPoints)
        .values({ slug, name, khmer, mode, feeCents, active })
        .returning();
      return { ...created, mode: created.mode as FulfillmentMode };
    }
    const pointId = sanitizeInt(id, 'Location ID', 1, 2147483647);
    const [updated] = await db
      .update(campusPoints)
      .set({ slug, name, khmer, mode, feeCents, active })
      .where(eq(campusPoints.id, pointId))
      .returning();
    if (!updated) throw new HttpError(404, 'Campus location not found.');
    return { ...updated, mode: updated.mode as FulfillmentMode };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (isPgUniqueViolation(error)) {
      throw new HttpError(409, 'A location with that slug already exists.');
    }
    console.error('Failed to save campus location:', error);
    throw new Error('Could not save campus location.', { cause: error });
  }
}

export async function deleteCampusPoint(id: number): Promise<void> {
  const pointId = sanitizeInt(id, 'Location ID', 1, 2147483647);
  try {
    const used = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.locationId, pointId))
      .limit(1);
    if (used.length) {
      await db.update(campusPoints).set({ active: false }).where(eq(campusPoints.id, pointId));
      return;
    }
    const deleted = await db
      .delete(campusPoints)
      .where(eq(campusPoints.id, pointId))
      .returning({ id: campusPoints.id });
    if (!deleted.length) throw new HttpError(404, 'Campus location not found.');
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to delete campus location:', error);
    throw new Error('Could not delete campus location.', { cause: error });
  }
}

// ---------- ORDERS ----------

export async function listAllOrders(): Promise<AdminOrderDTO[]> {
  try {
    const orderRows = await db
      .select({
        id: orders.id,
        reference: orders.reference,
        status: orders.status,
        mode: orders.mode,
        locationName: orders.locationName,
        notes: orders.notes,
        feeCents: orders.feeCents,
        totalCents: orders.totalCents,
        timeline: orders.timeline,
        createdAt: orders.createdAt,
        customerName: users.name,
        customerEmail: users.email,
        customerAccountType: users.accountType,
      })
      .from(orders)
      .innerJoin(users, eq(orders.userId, users.id))
      .orderBy(desc(orders.createdAt))
      .limit(150);

    if (!orderRows.length) return [];

    const orderIds = orderRows.map((r) => r.id);
    const items = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const map = new Map<number, typeof items>();
    for (const item of items) {
      const list = map.get(item.orderId) ?? [];
      list.push(item);
      map.set(item.orderId, list);
    }

    return orderRows.map((row) => ({
      id: row.id,
      reference: row.reference,
      status: row.status,
      mode: row.mode as FulfillmentMode,
      locationName: row.locationName,
      notes: row.notes,
      feeCents: row.feeCents,
      totalCents: row.totalCents,
      items: (map.get(row.id) ?? []).map((item) => ({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        unitCents: item.unitCents,
      })),
      timeline: row.timeline ?? [],
      createdAt: row.createdAt.toISOString(),
      customerName: row.customerName,
      customerEmail: row.customerEmail,
      customerAccountType: row.customerAccountType as AccountType,
    }));
  } catch (error) {
    console.error('Failed to list admin orders:', error);
    throw new Error('Could not load orders.', { cause: error });
  }
}

export async function updateOrderStatus(
  id: number,
  nextStatus: unknown,
): Promise<{ id: number; status: string; timeline: Array<{ status: string; at: string }> }> {
  const orderId = sanitizeInt(id, 'Order ID', 1, 2147483647);
  const status = typeof nextStatus === 'string' ? nextStatus.trim().toLowerCase() : '';

  try {
    const [existing] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    if (!existing) throw new HttpError(404, 'Order not found.');

    const allowed = ORDER_TRANSITIONS[existing.status] ?? [];
    if (!allowed.includes(status)) {
      throw new HttpError(
        400,
        `Cannot transition order from "${existing.status}" to "${status}".`,
      );
    }

    const timeline = [
      ...(existing.timeline ?? []),
      { status, at: new Date().toISOString() },
    ];

    const [updated] = await db
      .update(orders)
      .set({ status, timeline, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning({ id: orders.id, status: orders.status, timeline: orders.timeline });

    return updated;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to update order status:', error);
    throw new Error('Could not update order status.', { cause: error });
  }
}

// ---------- USERS ----------

export async function listAllUsers(): Promise<AdminUserDTO[]> {
  try {
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        campusId: users.campusId,
        accountType: users.accountType,
        suspended: users.suspended,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(200);

    return rows.map((row) => ({
      ...row,
      accountType: row.accountType as AccountType,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Failed to list users:', error);
    throw new Error('Could not load users.', { cause: error });
  }
}

export async function updateAdminUser(
  actingAdminId: number,
  targetUserId: number,
  input: Record<string, unknown>,
): Promise<AdminUserDTO> {
  const userId = sanitizeInt(targetUserId, 'User ID', 1, 2147483647);

  const updates: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date(),
  };

  if ('accountType' in input) {
    const role = typeof input.accountType === 'string' ? input.accountType : '';
    if (!VALID_ACCOUNT_TYPES.includes(role as AccountType)) {
      throw new HttpError(400, 'Select a valid account type.');
    }
    if (userId === actingAdminId && role !== 'admin') {
      throw new HttpError(400, 'You cannot remove your own admin role.');
    }
    updates.accountType = role;
  }

  if ('suspended' in input && typeof input.suspended === 'boolean') {
    if (userId === actingAdminId && input.suspended) {
      throw new HttpError(400, 'You cannot suspend your own account.');
    }
    updates.suspended = input.suspended;
  }

  try {
    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        campusId: users.campusId,
        accountType: users.accountType,
        suspended: users.suspended,
        createdAt: users.createdAt,
      });

    if (!updated) throw new HttpError(404, 'User not found.');
    return {
      ...updated,
      accountType: updated.accountType as AccountType,
      createdAt: updated.createdAt.toISOString(),
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to update user:', error);
    throw new Error('Could not update user account.', { cause: error });
  }
}

// ---------- STORE SETTINGS ----------

export async function updateCashEnabled(cashEnabled: boolean): Promise<{ cashEnabled: boolean }> {
  try {
    await db
      .update(storefrontSettings)
      .set({ cashEnabled, updatedAt: new Date() })
      .where(eq(storefrontSettings.slug, 'home'));
    return { cashEnabled };
  } catch (error) {
    console.error('Failed to update storefront settings:', error);
    throw new Error('Could not update payment settings.', { cause: error });
  }
}
