import { relations } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  campusId: text('campus_id').default('').notNull(),
  accountType: text('account_type').default('guest').notNull(),
  suspended: boolean('suspended').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const menuCategories = pgTable('menu_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  sortOrder: integer('sort_order').default(0).notNull(),
  name: text('name').notNull(),
  khmer: text('khmer'),
  icon: text('icon').default('bowl').notNull(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  sortOrder: integer('sort_order').default(0).notNull(),
  categoryId: integer('category_id')
    .references(() => menuCategories.id)
    .notNull(),
  name: text('name').notNull(),
  khmer: text('khmer'),
  imageUrl: text('image_url'),
  description: text('description').notNull(),
  descriptionKhmer: text('description_khmer'),
  ingredients: text('ingredients'),
  allergens: text('allergens'),
  priceCents: integer('price_cents').notNull(),
  studentCents: integer('student_cents'),
  lecturerCents: integer('lecturer_cents'),
  securityCents: integer('security_cents'),
  staffCents: integer('staff_cents'),
  minutes: integer('minutes').notNull(),
  rating: real('rating'),
  badge: text('badge'),
  featured: boolean('featured').default(false).notNull(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const campusPoints = pgTable('campus_points', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  khmer: text('khmer'),
  mode: text('mode').notNull(),
  feeCents: integer('fee_cents').default(0).notNull(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const storefrontSettings = pgTable('storefront_settings', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  brand: text('brand').notNull(),
  eyebrow: text('eyebrow'),
  headline: text('headline'),
  headlineKhmer: text('headline_khmer'),
  accent: text('accent'),
  accentKhmer: text('accent_khmer'),
  description: text('description'),
  descriptionKhmer: text('description_khmer'),
  heroUrl: text('hero_url'),
  promotionTitle: text('promotion_title'),
  promotionText: text('promotion_text'),
  cashEnabled: boolean('cash_enabled').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contentNodes = pgTable(
  'content_nodes',
  {
    id: serial('id').primaryKey(),
    parentId: integer('parent_id').references((): AnyPgColumn => contentNodes.id, {
      onDelete: 'cascade',
    }),
    pageSlug: text('page_slug').notNull(),
    nodeKey: text('node_key').notNull().unique(),
    nodeType: text('node_type').default('field').notNull(),
    label: text('label').notNull(),
    titleEn: text('title_en'),
    titleKm: text('title_km'),
    bodyEn: text('body_en'),
    bodyKm: text('body_km'),
    imageUrl: text('image_url'),
    linkUrl: text('link_url'),
    meta: jsonb('meta')
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('content_nodes_parent_id_idx').on(table.parentId),
    index('content_nodes_page_slug_idx').on(table.pageSlug),
  ],
);

export const cartItems = pgTable(
  'cart_items',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    quantity: integer('quantity').notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('cart_items_user_product_idx').on(table.userId, table.productId),
  ],
);

export const favorites = pgTable(
  'favorites',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('favorites_user_product_idx').on(table.userId, table.productId),
  ],
);

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  reference: text('reference').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  mode: text('mode').notNull(),
  locationId: integer('location_id')
    .references(() => campusPoints.id)
    .notNull(),
  locationName: text('location_name').notNull(),
  notes: text('notes').default('').notNull(),
  feeCents: integer('fee_cents').notNull(),
  totalCents: integer('total_cents').notNull(),
  status: text('status').default('placed').notNull(),
  timeline: jsonb('timeline')
    .$type<Array<{ status: string; at: string }>>()
    .default([])
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  name: text('name').notNull(),
  quantity: integer('quantity').notNull(),
  unitCents: integer('unit_cents').notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  cartItems: many(cartItems),
  favorites: many(favorites),
  orders: many(orders),
}));

export const menuCategoriesRelations = relations(menuCategories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one }) => ({
  category: one(menuCategories, {
    fields: [products.categoryId],
    references: [menuCategories.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  location: one(campusPoints, {
    fields: [orders.locationId],
    references: [campusPoints.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const contentNodesRelations = relations(contentNodes, ({ one, many }) => ({
  parent: one(contentNodes, {
    fields: [contentNodes.parentId],
    references: [contentNodes.id],
    relationName: 'content_node_hierarchy',
  }),
  children: many(contentNodes, {
    relationName: 'content_node_hierarchy',
  }),
}));
