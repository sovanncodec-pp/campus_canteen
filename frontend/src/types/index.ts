export type AccountType = 'guest' | 'student' | 'lecturer' | 'security' | 'staff';

export type FulfillmentMode = 'pickup' | 'delivery';

export type PanelType =
  | 'account'
  | 'cart'
  | 'orders'
  | 'favorites'
  | 'promotion'
  | 'location'
  | 'detail';

export interface MenuCategory {
  id: number;
  slug: string;
  name: string;
  khmer: string | null;
  icon: string;
}

export interface Product {
  id: number;
  slug: string;
  categoryId: number;
  name: string;
  khmer: string | null;
  imageUrl: string | null;
  description: string;
  descriptionKhmer: string | null;
  ingredients: string | null;
  allergens: string | null;
  priceCents: number;
  studentCents: number | null;
  lecturerCents: number | null;
  securityCents: number | null;
  staffCents: number | null;
  minutes: number;
  rating: number | null;
  badge: string | null;
  featured: boolean;
}

export interface CampusPoint {
  id: number;
  slug: string;
  name: string;
  khmer: string | null;
  mode: FulfillmentMode;
  feeCents: number;
}

export interface Storefront {
  brand: string;
  eyebrow: string | null;
  headline: string | null;
  headlineKhmer: string | null;
  accent: string | null;
  accentKhmer: string | null;
  description: string | null;
  descriptionKhmer: string | null;
  heroUrl: string | null;
  promotionTitle: string | null;
  promotionText: string | null;
  cashEnabled: boolean;
}

export interface StoreData {
  categories: MenuCategory[];
  products: Product[];
  points: CampusPoint[];
  content: Storefront | null;
}

export interface OrderItem {
  productId: number;
  name: string;
  quantity: number;
  unitCents: number;
}

export interface OrderTimelineEvent {
  status: string;
  at: string;
}

export interface Order {
  reference: string;
  status: string;
  mode: FulfillmentMode;
  locationName: string;
  notes: string;
  feeCents: number;
  totalCents: number;
  items: OrderItem[];
  timeline: OrderTimelineEvent[];
  createdAt: string;
}

export interface SessionState {
  user: {
    name: string;
    email: string;
    campusId: string;
    accountType: AccountType;
  } | null;
  cart: Array<{ id: number; quantity: number }>;
  favorites: number[];
  orders: Order[];
}

export const EMPTY_SESSION: SessionState = {
  user: null,
  cart: [],
  favorites: [],
  orders: [],
};

export const formatMoney = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

export function priceForRole(product: Product, role: AccountType): number {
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

export const uiClasses = {
  goldButton:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#e8c264] px-5 py-2.5 text-sm font-bold text-[#211909] transition-colors hover:bg-[#f1d289] disabled:cursor-not-allowed disabled:opacity-60',
  lineButton:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e5dfd4] px-4 py-2 text-sm font-semibold hover:bg-[#f5eee0] dark:border-white/20 dark:hover:bg-white/10',
  iconButton:
    'inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-[#eae4d9] bg-white/70 text-[#29251f] hover:bg-[#f9edd0] dark:border-white/15 dark:bg-white/10 dark:text-[#fff8ec]',
  inputClass:
    'min-h-11 w-full rounded-xl border border-[#dfd7ca] bg-white px-3 py-2 text-sm text-[#231e15] dark:border-white/20 dark:bg-[#292821] dark:text-white',
  sectionTag:
    'text-xs font-extrabold uppercase tracking-[.22em] text-[#76530f] dark:text-[#e8c264]',
};
