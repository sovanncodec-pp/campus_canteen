-- Campus Canteen PostgreSQL Schema Reference
-- Managed by Drizzle ORM (source of truth: src/db/schema.ts)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT,
  campus_id TEXT NOT NULL DEFAULT '',
  account_type TEXT NOT NULL DEFAULT 'guest',
  suspended BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS menu_categories (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  khmer TEXT,
  icon TEXT NOT NULL DEFAULT 'bowl',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  category_id INTEGER NOT NULL REFERENCES menu_categories(id),
  name TEXT NOT NULL,
  khmer TEXT,
  image_url TEXT,
  description TEXT NOT NULL,
  description_khmer TEXT,
  ingredients TEXT,
  allergens TEXT,
  price_cents INTEGER NOT NULL,
  student_cents INTEGER,
  lecturer_cents INTEGER,
  security_cents INTEGER,
  staff_cents INTEGER,
  minutes INTEGER NOT NULL,
  rating REAL,
  badge TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campus_points (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  khmer TEXT,
  mode TEXT NOT NULL,
  fee_cents INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS storefront_settings (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  brand TEXT NOT NULL,
  eyebrow TEXT,
  headline TEXT,
  headline_khmer TEXT,
  accent TEXT,
  accent_khmer TEXT,
  description TEXT,
  description_khmer TEXT,
  hero_url TEXT,
  promotion_title TEXT,
  promotion_text TEXT,
  cash_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS cart_items_user_product_idx ON cart_items(user_id, product_id);

CREATE TABLE IF NOT EXISTS favorites (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS favorites_user_product_idx ON favorites(user_id, product_id);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  mode TEXT NOT NULL,
  location_id INTEGER NOT NULL REFERENCES campus_points(id),
  location_name TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  fee_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'placed',
  timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_cents INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS content_nodes (
  id SERIAL PRIMARY KEY,
  parent_id INTEGER REFERENCES content_nodes(id) ON DELETE CASCADE,
  page_slug TEXT NOT NULL,
  node_key TEXT NOT NULL UNIQUE,
  node_type TEXT NOT NULL DEFAULT 'field',
  label TEXT NOT NULL,
  title_en TEXT,
  title_km TEXT,
  body_en TEXT,
  body_km TEXT,
  image_url TEXT,
  link_url TEXT,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS content_nodes_parent_id_idx ON content_nodes(parent_id);
CREATE INDEX IF NOT EXISTS content_nodes_page_slug_idx ON content_nodes(page_slug);
