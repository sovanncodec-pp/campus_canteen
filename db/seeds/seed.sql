-- Idempotent starter seed data for Campus Canteen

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
  'Sign in with your Google account and add your campus ID to save favorites, reorder quickly, and unlock verified member rates.',
  true
)
ON CONFLICT (slug) DO NOTHING;
