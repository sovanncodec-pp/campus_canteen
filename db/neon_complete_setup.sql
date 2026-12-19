-- =====================================================================
-- Campus Canteen — Complete Neon PostgreSQL Setup Script
-- Run this entire file ONCE in Neon's SQL Editor (safe to re-run).
-- =====================================================================

-- 1. SCHEMA TABLES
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
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;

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

-- 2. STARTER MENU, POINTS & SETTINGS
INSERT INTO menu_categories (slug, sort_order, name, khmer, icon, active) VALUES
  ('breakfast', 1, 'Breakfast', 'អាហារពេលព្រឹក', 'sun', true),
  ('rice-noodles', 2, 'Rice & Noodles', 'បាយ និងមី', 'bowl', true),
  ('snacks', 3, 'Snacks', 'អាហារសម្រន់', 'snack', true),
  ('coffee', 4, 'Coffee', 'កាហ្វេ', 'coffee', true),
  ('tea-drinks', 5, 'Tea & Drinks', 'តែ និងភេសជ្ជៈ', 'tea', true),
  ('desserts', 6, 'Desserts', 'បង្អែម', 'dessert', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (
  slug, sort_order, category_id, name, khmer, image_url, description, description_khmer,
  ingredients, allergens, price_cents, student_cents, lecturer_cents, security_cents,
  staff_cents, minutes, rating, badge, featured, active
) VALUES
  (
    'grilled-pork-rice', 1, (SELECT id FROM menu_categories WHERE slug = 'breakfast'),
    'Grilled Pork & Rice', 'បាយសាច់ជ្រូក', NULL,
    'Char-grilled marinated pork over warm jasmine rice with pickled vegetables and clear broth.',
    'សាច់ជ្រូកអាំងប្រឡាក់គ្រឿងជាមួយបាយស ជ្រក់ និងស៊ុបក្តៅ។',
    'Jasmine rice, pork shoulder, garlic, palm sugar, pickled radish, cucumber',
    'Soy', 250, 200, 225, 200, 200, 8, 4.9, 'Popular', true, true
  ),
  (
    'lemongrass-chicken-bowl', 2, (SELECT id FROM menu_categories WHERE slug = 'rice-noodles'),
    'Lemongrass Chicken Bowl', 'បាយមាន់គ្រឿង', NULL,
    'Tender grilled chicken glazed with lemongrass and lime, served with steamed rice and herbs.',
    'សាច់មាន់អាំងស្លឹកគ្រៃ ជាមួយបាយស និងបន្លែស្រស់។',
    'Chicken thigh, lemongrass, jasmine rice, fresh herbs, chili lime dressing',
    'Fish sauce', 325, 275, 300, 250, 275, 10, 4.8, 'Chef pick', true, true
  ),
  (
    'beef-lok-lak', 3, (SELECT id FROM menu_categories WHERE slug = 'rice-noodles'),
    'Beef Lok Lak', 'ឡុកឡាក់សាច់គោ', NULL,
    'Wok-seared marinated beef cubes with crisp lettuce, tomatoes, fried egg, and Kampot pepper lime dip.',
    'សាច់គោឆាឡុកឡាក់ ជាមួយសាឡាត់ ពងមាន់ចៀន និងទឹកម្រេចក្រូចឆ្មា។',
    'Beef sirloin, Kampot black pepper, lime, egg, lettuce, tomato, rice',
    'Egg, Soy', 400, 350, 375, 325, 350, 12, 4.9, NULL, true, true
  ),
  (
    'campus-iced-latte', 4, (SELECT id FROM menu_categories WHERE slug = 'coffee'),
    'Campus Iced Latte', 'កាហ្វេទឹកដោះគោទឹកកក', NULL,
    'Double-shot roasted espresso poured over chilled milk with optional palm sugar syrup.',
    'កាហ្វេអេសប្រេសូជាមួយទឹកដោះគោត្រជាក់ និងស្ករត្នោត។',
    'Espresso, fresh milk, ice',
    'Dairy', 200, 150, 175, 150, 150, 4, 4.8, 'Best seller', true, true
  ),
  (
    'morning-kuy-teav', 5, (SELECT id FROM menu_categories WHERE slug = 'breakfast'),
    'Morning Kuy Teav', 'គុយទាវ', NULL,
    'Savory slow-simmered noodle soup topped with sliced pork, bean sprouts, chives, and crispy garlic.',
    'គុយទាវទឹកស៊ុបក្តៅ ជាមួយសាច់ជ្រូក សណ្តែកបណ្តុះ និងខ្ទឹមបំពង។',
    'Rice noodles, pork broth, bean sprouts, chives, fried garlic, lime',
    'Fish sauce', 275, 225, 250, 225, 225, 7, 4.7, NULL, false, true
  ),
  (
    'crispy-spring-rolls', 6, (SELECT id FROM menu_categories WHERE slug = 'snacks'),
    'Crispy Spring Rolls', 'ចៃយ៉', NULL,
    'Golden vegetable and glass-noodle rolls served with sweet chili dipping sauce.',
    'ចៃយ៉បន្លែស្រួយ ជាមួយទឹកជ្រលក់ផ្អែមហឹរ។',
    'Glass noodles, taro, carrot, cabbage, sweet chili sauce',
    'Gluten', 175, 150, 150, 125, 150, 6, 4.6, NULL, false, true
  ),
  (
    'iced-honey-lemon-tea', 7, (SELECT id FROM menu_categories WHERE slug = 'tea-drinks'),
    'Iced Honey Lemon Tea', 'តែក្រូចឆ្មាទឹកឃ្មុំ', NULL,
    'Refreshing brewed black tea lightly sweetened with wildflower honey and fresh lime.',
    'តែទឹកកកក្រូចឆ្មា និងទឹកឃ្មុំស្រស់។',
    'Black tea, fresh lime, honey, ice',
    'None', 150, 125, 125, 100, 125, 3, 4.7, NULL, false, true
  ),
  (
    'mango-sticky-rice', 8, (SELECT id FROM menu_categories WHERE slug = 'desserts'),
    'Mango Sticky Rice', 'បាយដំណើបស្វាយទុំ', NULL,
    'Sweet ripe mango slices alongside warm coconut sticky rice and toasted sesame seeds.',
    'បាយដំណើបខ្ទិះដូង ជាមួយស្វាយទុំផ្អែម។',
    'Sticky rice, ripe mango, coconut cream, palm sugar, sesame',
    'Sesame', 225, 200, 200, 175, 200, 5, 4.9, 'Seasonal', false, true
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO campus_points (slug, name, khmer, mode, fee_cents, active) VALUES
  ('main-canteen-counter', 'Main Canteen Counter', 'បញ្ជរអាហារដ្ឋានធំ', 'pickup', 0, true),
  ('library-coffee-bar', 'Library Coffee Bar', 'បារកាហ្វេបណ្ណាល័យ', 'pickup', 0, true),
  ('admin-front-desk', 'Administration Front Desk', 'តុទទួលភ្ញៀវអគាររដ្ឋបាល', 'delivery', 50, true),
  ('building-b-reception', 'Building B Reception', 'តុទទួលភ្ញៀវអគារ B', 'delivery', 50, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO storefront_settings (
  slug, brand, eyebrow, headline, headline_khmer, accent, accent_khmer,
  description, description_khmer, hero_url, promotion_title, promotion_text, cash_enabled
) VALUES (
  'home',
  'Campus Canteen',
  'Freshly made on campus',
  'Delicious Moments,',
  'ពេលវេលាដ៏ឆ្ងាញ់',
  'Right on Campus.',
  'នៅក្នុងសាកលវិទ្យាល័យ។',
  'Discover your favorite meals and drinks, order in seconds, and enjoy convenient campus pickup or front desk delivery.',
  'រកមុខម្ហូប និងភេសជ្ជៈដែលអ្នកចូលចិត្ត ហើយជ្រើសរើសទៅយក ឬដឹកជញ្ជូនក្នុងសាកលវិទ្យាល័យ។',
  '/canteen/hero.webp',
  'Member pricing for campus accounts',
  'Create an account and add your campus ID to save favorites, reorder quickly, and unlock verified member rates.',
  true
)
ON CONFLICT (slug) DO NOTHING;

-- 3. HIERARCHICAL CMS TREE (Page -> Section -> Field/Item)
INSERT INTO content_nodes (parent_id, page_slug, node_key, node_type, label, title_en, title_km, sort_order, is_active) VALUES
  (NULL, 'global', 'page.global', 'page', 'Global Header & Nav', 'Global Header & Navigation', 'ក្បាលទំព័រ និងម៉ឺនុយ', 1, true),
  (NULL, 'home',   'page.home',   'page', 'Home Page',           'Home Page',                'ទំព័រដើម',            2, true),
  (NULL, 'modals', 'page.modals', 'page', 'Dialogs & Checkout',  'Dialogs & Checkout',       'ប្រអប់សន្ទនា និងការទូទាត់', 3, true),
  (NULL, 'footer', 'page.footer', 'page', 'Footer',              'Footer',                   'បាតទំព័រ',             4, true)
ON CONFLICT (node_key) DO NOTHING;

INSERT INTO content_nodes (parent_id, page_slug, node_key, node_type, label, title_en, title_km, body_en, body_km, image_url, sort_order, is_active) VALUES
  ((SELECT id FROM content_nodes WHERE node_key = 'page.global'), 'global', 'global.brand',       'section', 'Brand Identity',        'Campus Canteen',     'អាហារដ្ឋានសាកលវិទ្យាល័យ', 'Your campus. Your food.', 'សាកលវិទ្យាល័យរបស់អ្នក។ អាហាររបស់អ្នក។', NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.global'), 'global', 'global.nav',         'section', 'Desktop Navigation',    'Navigation',         'ម៉ឺនុយ', NULL, NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.global'), 'global', 'global.search',      'section', 'Search Bar',            'Search',             'ស្វែងរក', NULL, NULL, NULL, 3, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.global'), 'global', 'global.mobile_nav',  'section', 'Mobile Navigation',     'Mobile Nav',         'ម៉ឺនុយទូរសព្ទ', NULL, NULL, NULL, 4, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'page.home'),   'home',   'home.hero',          'section', 'Hero Banner',           'Hero Banner',        'ផ្ទាំងមុខទំព័រ', NULL, NULL, '/canteen/hero.webp', 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.home'),   'home',   'home.options',       'section', 'Ordering Options Bar',  'Ordering Options',   'ជម្រើសបញ្ជាទិញ', NULL, NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.home'),   'home',   'home.categories',    'section', 'Categories Section',    'Categories',         'ប្រភេទម្ហូប', NULL, NULL, NULL, 3, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.home'),   'home',   'home.menu',          'section', 'Menu Grid Section',     'Campus Menu',        'ម៉ឺនុយសាកលវិទ្យាល័យ', NULL, NULL, NULL, 4, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.home'),   'home',   'home.promo',         'section', 'Campus Perks Banner',   'Campus Perks Banner','ផ្ទាំងអត្ថប្រយោជន៍', NULL, NULL, NULL, 5, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'page.modals'), 'modals', 'modals.account',     'section', 'Account Dialog',        'My account',         'គណនីរបស់ខ្ញុំ', NULL, NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.modals'), 'modals', 'modals.cart',        'section', 'Cart & Checkout',       'Your cart',          'កន្ត្រករបស់អ្នក', NULL, NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.modals'), 'modals', 'modals.orders',      'section', 'Orders Dialog',         'My orders',          'ការបញ្ជាទិញ', NULL, NULL, NULL, 3, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.modals'), 'modals', 'modals.favorites',   'section', 'Favorites Dialog',      'Favorites',          'ចំណូលចិត្ត', NULL, NULL, NULL, 4, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'page.modals'), 'modals', 'modals.promotion',   'section', 'Promotions Dialog',     'Campus offers',      'ការផ្តល់ជូន', NULL, NULL, NULL, 5, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'page.footer'), 'footer', 'footer.content',     'section', 'Footer Text & Links',   'Footer Content',     'មាតិកាបាតទំព័រ', NULL, NULL, NULL, 1, true)
ON CONFLICT (node_key) DO NOTHING;

INSERT INTO content_nodes (parent_id, page_slug, node_key, node_type, label, title_en, title_km, body_en, body_km, sort_order, is_active) VALUES
  ((SELECT id FROM content_nodes WHERE node_key = 'global.nav'),        'global', 'global.nav.home',             'item',  'Home Link',           'Home',         'ទំព័រដើម',     NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'global.nav'),        'global', 'global.nav.explore',          'item',  'Explore Link',        'Explore Menu', 'មើលម៉ឺនុយ',     NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'global.nav'),        'global', 'global.nav.categories',       'item',  'Categories Link',     'Categories',   'ប្រភេទ',        NULL, NULL, 3, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'global.nav'),        'global', 'global.nav.promotions',       'item',  'Promotions Link',     'Promotions',   'ការផ្តល់ជូន',    NULL, NULL, 4, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'global.nav'),        'global', 'global.nav.orders',           'item',  'Orders Link',         'My Orders',    'ការបញ្ជាទិញ',    NULL, NULL, 5, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'global.search'),     'global', 'global.search.placeholder',   'field', 'Search Placeholder',  'Search dishes, drinks, or ingredients…', 'ស្វែងរកម្ហូប ភេសជ្ជៈ ឬគ្រឿងផ្សំ…', NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'global.search'),     'global', 'global.search.button',        'field', 'Search Button Label', 'Search',       'ស្វែងរក',       NULL, NULL, 2, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'global.mobile_nav'), 'global', 'global.mobile_nav.home',      'item',  'Home Tab',            'Home',         'ទំព័រដើម',     NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'global.mobile_nav'), 'global', 'global.mobile_nav.explore',   'item',  'Explore Tab',         'Explore',      'មើលម៉ឺនុយ',     NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'global.mobile_nav'), 'global', 'global.mobile_nav.orders',    'item',  'Orders Tab',          'Orders',       'ការបញ្ជាទិញ',    NULL, NULL, 3, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'global.mobile_nav'), 'global', 'global.mobile_nav.cart',      'item',  'Cart Tab',            'Cart',         'កន្ត្រក',        NULL, NULL, 4, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'global.mobile_nav'), 'global', 'global.mobile_nav.profile',   'item',  'Profile Tab',         'Profile',      'ប្រវត្តិរូប',     NULL, NULL, 5, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'home.hero'), 'home', 'home.hero.eyebrow',        'field', 'Eyebrow Badge',    'Freshly made on campus', 'ចម្អិនថ្មីៗក្នុងសាកលវិទ្យាល័យ', NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.hero'), 'home', 'home.hero.headline',       'field', 'Headline Line 1',  'Delicious Moments,',     'ពេលវេលាដ៏ឆ្ងាញ់',            NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.hero'), 'home', 'home.hero.accent',         'field', 'Headline Accent',  'Right on Campus.',       'នៅក្នុងសាកលវិទ្យាល័យ។',       NULL, NULL, 3, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.hero'), 'home', 'home.hero.description',    'field', 'Description',      NULL, NULL, 'Discover your favorite meals and drinks, order in seconds, and enjoy convenient campus pickup or front desk delivery.', 'រកមុខម្ហូប និងភេសជ្ជៈដែលអ្នកចូលចិត្ត ហើយជ្រើសរើសទៅយក ឬដឹកជញ្ជូនក្នុងសាកលវិទ្យាល័យ។', 4, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.hero'), 'home', 'home.hero.cta_primary',    'field', 'Primary Button',   'Explore Menu',           'មើលម៉ឺនុយ',                  NULL, NULL, 5, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.hero'), 'home', 'home.hero.cta_secondary',  'field', 'Secondary Button', 'View My Orders',         'មើលការបញ្ជាទិញ',             NULL, NULL, 6, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.hero'), 'home', 'home.hero.floating_badge', 'item',  'Floating Badge',   'From the canteen',       'ពីអាហារដ្ឋាន',                'Freshly prepared for you', 'រៀបចំថ្មីសម្រាប់អ្នក', 7, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'home.options'), 'home', 'home.options.pickup',   'item',  'Self Pickup Card', 'Self Pickup',            'ទៅយកផ្ទាល់',                  'Collect at a campus canteen', 'ទៅយកនៅអាហារដ្ឋាន', 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.options'), 'home', 'home.options.delivery', 'item',  'Delivery Card',    'Front Desk Delivery',    'ដឹកដល់តុទទួលភ្ញៀវ',           'Delivered to designated campus desks', 'ដឹកជញ្ជូនដល់ទីតាំងដែលបានកំណត់', 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.options'), 'home', 'home.options.perks',    'item',  'Campus Perks Card','Campus Perks',           'អត្ថប្រយោជន៍',                'Special pricing for campus members', 'តម្លៃពិសេសសម្រាប់សមាជិក', 3, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'home.categories'), 'home', 'home.categories.tag',       'field', 'Section Eyebrow',   'Find your flavor',     'ស្វែងរករសជាតិ',    NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.categories'), 'home', 'home.categories.heading',   'field', 'Section Heading',   'Explore by Category',  'មើលតាមប្រភេទ',     NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.categories'), 'home', 'home.categories.all_label', 'field', 'All Items Chip',    'All Items',            'ទាំងអស់',          NULL, NULL, 3, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'home.menu'), 'home', 'home.menu.tag',               'field', 'Section Eyebrow',     'The campus menu',   'ម៉ឺនុយសាកលវិទ្យាល័យ', NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.menu'), 'home', 'home.menu.featured_heading',  'field', 'Featured Heading',    'Campus Favorites',  'ម្ហូបពេញនិយម',        NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.menu'), 'home', 'home.menu.explore_heading',   'field', 'Full Menu Heading',   'Explore the Menu',  'មើលម៉ឺនុយ',           NULL, NULL, 3, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.menu'), 'home', 'home.menu.featured_subtitle', 'field', 'Featured Subtitle',   NULL, NULL, 'The dishes and drinks our campus keeps coming back for.', 'ម្ហូប និងភេសជ្ជៈពេញនិយមនៅក្នុងសាកលវិទ្យាល័យ។', 4, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.menu'), 'home', 'home.menu.view_all_cta',      'field', 'View All Button',     'View Full Menu',    'មើលម៉ឺនុយទាំងមូល',    NULL, NULL, 5, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'home.promo'), 'home', 'home.promo.tag',   'field', 'Banner Eyebrow', 'Campus perks',                        'អត្ថប្រយោជន៍', NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.promo'), 'home', 'home.promo.title', 'field', 'Banner Title',   'Member pricing for campus accounts',  'តម្លៃសមាជិកសម្រាប់គណនីសាកលវិទ្យាល័យ', NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.promo'), 'home', 'home.promo.body',  'field', 'Banner Copy',    NULL, NULL, 'Create an account and add your campus ID to save favorites, reorder quickly, and unlock verified member rates.', 'បង្កើតគណនី ហើយបញ្ចូលអត្តលេខសាកលវិទ្យាល័យ ដើម្បីរក្សាទុកចំណូលចិត្ត និងទទួលបានតម្លៃសមាជិក។', 3, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'home.promo'), 'home', 'home.promo.cta',   'field', 'Banner Button',  'See campus offers',                   'មើលការផ្តល់ជូន', NULL, NULL, 4, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'modals.account'),   'modals', 'modals.account.title',         'field', 'Modal Title',          'My account',     'គណនីរបស់ខ្ញុំ', NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'modals.account'),   'modals', 'modals.account.signin_prompt', 'field', 'Sign-in Prompt',       NULL, NULL, 'Sign in or create an account to save favorites, sync your cart, and place orders.', 'ចូលប្រើ ឬបង្កើតគណនីដើម្បីរក្សាទុកចំណូលចិត្ត និងបញ្ជាទិញ។', 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'modals.account'),   'modals', 'modals.account.guest_note',    'field', 'Guest Account Notice', NULL, NULL, 'Campus pricing becomes available after an administrator verifies your campus ID.', 'តម្លៃសមាជិកនឹងអាចប្រើបានបន្ទាប់ពីអ្នកគ្រប់គ្រងផ្ទៀងផ្ទាត់អត្តលេខរបស់អ្នក។', 3, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'modals.cart'),      'modals', 'modals.cart.title',            'field', 'Modal Title',          'Your cart',       'កន្ត្រករបស់អ្នក', NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'modals.cart'),      'modals', 'modals.cart.empty',            'field', 'Empty Cart Message',   'Your cart is empty.', 'កន្ត្រករបស់អ្នកទទេ។', NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'modals.cart'),      'modals', 'modals.cart.payment_box',      'item',  'Cash Payment Notice',  'Cash at handover', 'បង់សាច់ប្រាក់ពេលទទួល', 'KHQR is not connected. No online payment will be requested.', 'KHQR មិនទាន់បានភ្ជាប់ទេ។', 3, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'modals.cart'),      'modals', 'modals.cart.checkout_cta',     'field', 'Place Order Button',   'Place cash order', 'បញ្ជាទិញ', NULL, NULL, 4, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'modals.orders'),    'modals', 'modals.orders.title',          'field', 'Modal Title',          'My orders',       'ការបញ្ជាទិញ', NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'modals.orders'),    'modals', 'modals.orders.empty',          'field', 'Empty Orders Message', 'No orders yet.',  'មិនទាន់មានការបញ្ជាទិញទេ។', NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'modals.orders'),    'modals', 'modals.orders.signin_prompt',  'field', 'Sign-in Prompt',       NULL, NULL, 'Sign in to view your order history and track active orders.', 'ចូលប្រើដើម្បីមើល និងតាមដានការបញ្ជាទិញ។', 3, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'modals.favorites'), 'modals', 'modals.favorites.title',       'field', 'Modal Title',          'Favorites',       'ចំណូលចិត្ត', NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'modals.favorites'), 'modals', 'modals.favorites.empty',       'field', 'Empty Message',        'Save a dish using the heart button.', 'ចុចប៊ូតុងបេះដូងដើម្បីរក្សាទុកម្ហូប។', NULL, NULL, 2, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'modals.promotion'), 'modals', 'modals.promotion.title',       'field', 'Modal Title',          'Campus offers',   'ការផ្តល់ជូន', NULL, NULL, 1, true),

  ((SELECT id FROM content_nodes WHERE node_key = 'footer.content'),   'footer', 'footer.tagline',               'field', 'Footer Tagline',       'Your Campus. Your Food. Your Convenience.', 'សាកលវិទ្យាល័យរបស់អ្នក។ អាហាររបស់អ្នក។', NULL, NULL, 1, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'footer.content'),   'footer', 'footer.label',                 'field', 'Right Side Label',     'Campus Canteen', 'អាហារដ្ឋានសាកលវិទ្យាល័យ', NULL, NULL, 2, true),
  ((SELECT id FROM content_nodes WHERE node_key = 'footer.content'),   'footer', 'footer.admin_link',            'field', 'Admin Link Label',     'Admin Portal',   'ផ្ទាំងគ្រប់គ្រង', NULL, NULL, 3, true)
ON CONFLICT (node_key) DO NOTHING;

-- 4. OPTIONAL: Promote your signed-in account to admin after first Google sign-in
-- UPDATE users SET account_type = 'admin' WHERE LOWER(email) = 'sovanncodec@gmail.com';
