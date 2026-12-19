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
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-[#f5dfa0]/80 bg-gradient-to-b from-[#f0cf79] to-[#dfaf4a] px-5 py-2.5 text-sm font-semibold text-[#211909] shadow-[0_6px_20px_rgba(184,132,34,0.28),inset_0_1px_0_rgba(255,255,255,0.65)] transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60',
  lineButton:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-white/75 bg-white/55 px-4 py-2 text-sm font-semibold text-[#262016] shadow-[0_4px_16px_rgba(86,56,20,0.06),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-xl transition-all hover:bg-white/78 dark:border-white/15 dark:bg-white/[0.08] dark:text-[#fff8eb] dark:shadow-[0_4px_16px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.12)] dark:hover:bg-white/[0.14]',
  iconButton:
    'inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/75 bg-white/55 text-[#29251f] shadow-[0_4px_14px_rgba(86,56,20,0.07),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-xl transition-all hover:bg-white/82 dark:border-white/15 dark:bg-white/[0.09] dark:text-[#fff8ec] dark:hover:bg-white/[0.16]',
  inputClass:
    'min-h-11 w-full rounded-2xl border border-white/75 bg-white/62 px-3.5 py-2 text-sm text-[#231e15] shadow-[inset_0_1px_2px_rgba(86,56,20,0.06)] backdrop-blur-xl transition-all placeholder:text-[#7c705d] focus:bg-white/85 dark:border-white/15 dark:bg-white/[0.08] dark:text-white dark:placeholder:text-white/50 dark:focus:bg-white/[0.12]',
  sectionTag:
    'text-xs font-bold uppercase tracking-[.2em] text-[#7a5610] dark:text-[#e8c264]',
};
