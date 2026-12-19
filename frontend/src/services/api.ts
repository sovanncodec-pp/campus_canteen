import { authFetch } from './authClient';
import type {
  AccountType,
  AdminOverviewData,
  AdminUser,
  CampusPoint,
  ContentNode,
  FulfillmentMode,
  MenuCategory,
  Product,
  SessionState,
  StoreData,
} from '../types';

async function parseJson<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : 'Please try again.';
    throw new Error(message);
  }
  return payload as T;
}

export async function fetchStoreData(): Promise<StoreData> {
  const response = await fetch('/api/store', { cache: 'no-store' });
  return parseJson<StoreData>(response);
}

export async function fetchSession(): Promise<SessionState> {
  const response = await authFetch('/api/session', { cache: 'no-store' });
  return parseJson<SessionState>(response);
}

export async function updateCartItem(id: number, quantity: number): Promise<SessionState> {
  const response = await authFetch('/api/session/cart', {
    method: 'POST',
    body: JSON.stringify({ id, quantity }),
  });
  return parseJson<SessionState>(response);
}

export async function toggleFavoriteItem(id: number): Promise<SessionState> {
  const response = await authFetch('/api/session/favorite', {
    method: 'POST',
    body: JSON.stringify({ id }),
  });
  return parseJson<SessionState>(response);
}

export async function updateProfile(input: {
  name?: string;
  campusId?: string;
}): Promise<SessionState> {
  const response = await authFetch('/api/session/profile', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return parseJson<SessionState>(response);
}

export async function submitCashOrder(input: {
  mode: FulfillmentMode;
  location: number;
  payment: 'cash';
  key: string;
  notes: string;
}): Promise<SessionState> {
  const response = await authFetch('/api/session/checkout', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return parseJson<SessionState>(response);
}

// ---------- ADMIN API ----------

export async function fetchAdminOverview(): Promise<AdminOverviewData> {
  const response = await authFetch('/api/admin/overview', { cache: 'no-store' });
  return parseJson<AdminOverviewData>(response);
}

export async function createContentNodeApi(
  input: Partial<ContentNode> & { pageSlug: string; nodeKey: string; label: string },
): Promise<{ node: ContentNode }> {
  const response = await authFetch('/api/admin/content', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return parseJson<{ node: ContentNode }>(response);
}

export async function updateContentNodeApi(
  id: number,
  input: Partial<ContentNode>,
): Promise<{ node: ContentNode }> {
  const response = await authFetch(`/api/admin/content/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return parseJson<{ node: ContentNode }>(response);
}

export async function deleteContentNodeApi(id: number): Promise<{ ok: boolean }> {
  const response = await authFetch(`/api/admin/content/${id}`, { method: 'DELETE' });
  return parseJson<{ ok: boolean }>(response);
}

export async function saveCategoryApi(
  id: number | null,
  input: Partial<MenuCategory>,
): Promise<{ category: MenuCategory }> {
  const response = await authFetch(
    id === null ? '/api/admin/categories' : `/api/admin/categories/${id}`,
    {
      method: id === null ? 'POST' : 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return parseJson<{ category: MenuCategory }>(response);
}

export async function deleteCategoryApi(id: number): Promise<{ ok: boolean }> {
  const response = await authFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
  return parseJson<{ ok: boolean }>(response);
}

export async function saveProductApi(
  id: number | null,
  input: Partial<Product>,
): Promise<{ product: Product }> {
  const response = await authFetch(
    id === null ? '/api/admin/products' : `/api/admin/products/${id}`,
    {
      method: id === null ? 'POST' : 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return parseJson<{ product: Product }>(response);
}

export async function deleteProductApi(id: number): Promise<{ ok: boolean }> {
  const response = await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
  return parseJson<{ ok: boolean }>(response);
}

export async function saveCampusPointApi(
  id: number | null,
  input: Partial<CampusPoint>,
): Promise<{ point: CampusPoint }> {
  const response = await authFetch(
    id === null ? '/api/admin/points' : `/api/admin/points/${id}`,
    {
      method: id === null ? 'POST' : 'PATCH',
      body: JSON.stringify(input),
    },
  );
  return parseJson<{ point: CampusPoint }>(response);
}

export async function deleteCampusPointApi(id: number): Promise<{ ok: boolean }> {
  const response = await authFetch(`/api/admin/points/${id}`, { method: 'DELETE' });
  return parseJson<{ ok: boolean }>(response);
}

export async function updateOrderStatusApi(
  id: number,
  status: string,
): Promise<{ order: { id: number; status: string; timeline: Array<{ status: string; at: string }> } }> {
  const response = await authFetch(`/api/admin/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return parseJson(response);
}

export async function updateAdminUserApi(
  id: number,
  input: { accountType?: AccountType; suspended?: boolean },
): Promise<{ user: AdminUser }> {
  const response = await authFetch(`/api/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return parseJson<{ user: AdminUser }>(response);
}

export async function updateCashEnabledApi(cashEnabled: boolean): Promise<{ cashEnabled: boolean }> {
  const response = await authFetch('/api/admin/settings', {
    method: 'PATCH',
    body: JSON.stringify({ cashEnabled }),
  });
  return parseJson<{ cashEnabled: boolean }>(response);
}
