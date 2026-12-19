export type AccountType = 'guest' | 'student' | 'lecturer' | 'security' | 'staff' | 'admin';

export type FulfillmentMode = 'pickup' | 'delivery';

export type ContentNodeType = 'page' | 'section' | 'field' | 'item';

export interface ContentNodeDTO {
  id: number;
  parentId: number | null;
  pageSlug: string;
  nodeKey: string;
  nodeType: ContentNodeType;
  label: string;
  titleEn: string | null;
  titleKm: string | null;
  bodyEn: string | null;
  bodyKm: string | null;
  imageUrl: string | null;
  linkUrl: string | null;
  meta: Record<string, unknown>;
  sortOrder: number;
  isActive: boolean;
  updatedAt: string;
}

export interface CategoryDTO {
  id: number;
  slug: string;
  sortOrder?: number;
  name: string;
  khmer: string | null;
  icon: string;
  active?: boolean;
}

export interface ProductDTO {
  id: number;
  slug: string;
  sortOrder?: number;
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
  active?: boolean;
}

export interface CampusPointDTO {
  id: number;
  slug: string;
  name: string;
  khmer: string | null;
  mode: FulfillmentMode;
  feeCents: number;
  active?: boolean;
}

export interface StorefrontDTO {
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

export interface OrderItemDTO {
  productId: number;
  name: string;
  quantity: number;
  unitCents: number;
}

export interface OrderTimelineEvent {
  status: string;
  at: string;
}

export interface OrderDTO {
  id?: number;
  reference: string;
  status: string;
  mode: FulfillmentMode;
  locationName: string;
  notes: string;
  feeCents: number;
  totalCents: number;
  items: OrderItemDTO[];
  timeline: OrderTimelineEvent[];
  createdAt: string;
}

export interface AdminOrderDTO extends OrderDTO {
  id: number;
  customerName: string;
  customerEmail: string;
  customerAccountType: AccountType;
}

export interface AdminUserDTO {
  id: number;
  email: string;
  name: string;
  campusId: string;
  accountType: AccountType;
  suspended: boolean;
  createdAt: string;
}

export interface SessionDTO {
  user: {
    name: string;
    email: string;
    campusId: string;
    accountType: AccountType;
  } | null;
  cart: Array<{ id: number; quantity: number }>;
  favorites: number[];
  orders: OrderDTO[];
}
