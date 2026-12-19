import { createHash } from 'node:crypto';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../../../src/db/index.ts';
import {
  campusPoints,
  cartItems,
  orderItems,
  orders,
  products,
  storefrontSettings,
} from '../../../src/db/schema.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { AccountType, FulfillmentMode, OrderDTO } from '../models/types.ts';

function priceForRole(
  product: {
    priceCents: number;
    studentCents: number | null;
    lecturerCents: number | null;
    securityCents: number | null;
    staffCents: number | null;
  },
  role: AccountType,
): number {
  switch (role) {
    case 'student':
      return product.studentCents ?? product.priceCents;
    case 'lecturer':
      return product.lecturerCents ?? product.priceCents;
    case 'security':
      return product.securityCents ?? product.priceCents;
    case 'staff':
      return product.staffCents ?? product.priceCents;
    default:
      return product.priceCents;
  }
}

export async function getUserOrders(userId: number): Promise<OrderDTO[]> {
  try {
    const orderRows = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt))
      .limit(50);

    if (!orderRows.length) return [];

    const orderIds = orderRows.map((o) => o.id);
    const itemRows = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const itemsByOrder = new Map<number, typeof itemRows>();
    for (const item of itemRows) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    return orderRows.map((row) => ({
      reference: row.reference,
      status: row.status,
      mode: row.mode as FulfillmentMode,
      locationName: row.locationName,
      notes: row.notes,
      feeCents: row.feeCents,
      totalCents: row.totalCents,
      items: (itemsByOrder.get(row.id) ?? []).map((item) => ({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        unitCents: item.unitCents,
      })),
      timeline: row.timeline ?? [],
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Failed to fetch orders:', error);
    throw new Error('Could not load your orders. Please try again later.', { cause: error });
  }
}

export async function placeCashOrder(params: {
  userId: number;
  accountType: AccountType;
  mode: unknown;
  locationId: unknown;
  payment: unknown;
  idempotencyKey: unknown;
  notes: unknown;
}): Promise<void> {
  const mode = params.mode;
  const locationId = Number(params.locationId);
  const key = typeof params.idempotencyKey === 'string' ? params.idempotencyKey.trim() : '';
  const notes = typeof params.notes === 'string' ? params.notes.trim() : '';

  if (params.payment !== 'cash') {
    throw new HttpError(400, 'KHQR is not connected. No payment request was created.');
  }
  if (
    (mode !== 'pickup' && mode !== 'delivery') ||
    !Number.isInteger(locationId) ||
    locationId <= 0 ||
    !/^[a-f0-9-]{36}$/i.test(key) ||
    notes.length > 300
  ) {
    throw new HttpError(400, 'Select an eligible campus location.');
  }

  const reference = `CC-${createHash('sha256')
    .update(`${params.userId}:${key}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase()}`;

  try {
    const [existing] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.reference, reference), eq(orders.userId, params.userId)))
      .limit(1);

    if (existing) return;

    const [[settings], [point], cartRows] = await Promise.all([
      db
        .select({ cashEnabled: storefrontSettings.cashEnabled })
        .from(storefrontSettings)
        .where(eq(storefrontSettings.slug, 'home'))
        .limit(1),
      db
        .select()
        .from(campusPoints)
        .where(and(eq(campusPoints.id, locationId), eq(campusPoints.active, true)))
        .limit(1),
      db.select().from(cartItems).where(eq(cartItems.userId, params.userId)),
    ]);

    if (!settings?.cashEnabled || !point || point.mode !== mode) {
      throw new HttpError(400, 'That fulfillment or payment option is not available.');
    }

    if (!cartRows.length) {
      throw new HttpError(400, 'Your cart is empty.');
    }

    const productIds = cartRows.map((row) => row.productId);
    const productRows = await db
      .select()
      .from(products)
      .where(and(inArray(products.id, productIds), eq(products.active, true)));

    const productMap = new Map(productRows.map((p) => [p.id, p]));
    const pricedItems = cartRows.map((row) => {
      const product = productMap.get(row.productId);
      if (!product) {
        throw new HttpError(400, 'One or more items in your cart are no longer available.');
      }
      return {
        productId: product.id,
        name: product.name,
        quantity: row.quantity,
        unitCents: priceForRole(product, params.accountType),
      };
    });

    const feeCents = point.feeCents ?? 0;
    const totalCents = pricedItems.reduce(
      (sum, row) => sum + row.quantity * row.unitCents,
      feeCents,
    );
    const placedAt = new Date().toISOString();

    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(orders)
        .values({
          reference,
          userId: params.userId,
          mode,
          locationId: point.id,
          locationName: point.name,
          notes,
          feeCents,
          totalCents,
          status: 'placed',
          timeline: [{ status: 'placed', at: placedAt }],
        })
        .returning({ id: orders.id });

      await tx.insert(orderItems).values(
        pricedItems.map((item) => ({
          orderId: created.id,
          productId: item.productId,
          name: item.name,
          quantity: item.quantity,
          unitCents: item.unitCents,
        })),
      );

      await tx.delete(cartItems).where(eq(cartItems.userId, params.userId));
    });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to place order:', error);
    throw new Error('Unable to place your order. Please try again later.', { cause: error });
  }
}
