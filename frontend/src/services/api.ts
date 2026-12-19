import { authFetch } from './firebase';
import type { FulfillmentMode, SessionState, StoreData } from '../types';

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
