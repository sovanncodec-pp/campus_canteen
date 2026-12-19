import type { AccountType } from '../types';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  campusId: string;
  accountType: AccountType;
}

type AuthListener = (user: AuthUser | null) => void;

// Hold the server-verified Bearer token in JS memory only (no browser storage).
let memoryToken: string | null = null;
let currentUser: AuthUser | null = null;
const listeners = new Set<AuthListener>();

function emit() {
  for (const listener of listeners) {
    listener(currentUser);
  }
}

export function getCurrentAuthUser(): AuthUser | null {
  return currentUser;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function subscribeAuth(listener: AuthListener): () => void {
  listeners.add(listener);
  listener(currentUser);
  return () => {
    listeners.delete(listener);
  };
}

async function parseAuthResponse(response: Response): Promise<{ token: string; user: AuthUser }> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : 'Please try again.';
    throw new Error(message);
  }
  return payload as { token: string; user: AuthUser };
}

export async function signUpWithEmail(input: {
  name: string;
  email: string;
  password: string;
  campusId?: string;
}): Promise<AuthUser> {
  const response = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseAuthResponse(response);
  memoryToken = data.token;
  currentUser = data.user;
  emit();
  return data.user;
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const response = await fetch('/api/auth/signin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseAuthResponse(response);
  memoryToken = data.token;
  currentUser = data.user;
  emit();
  return data.user;
}

export async function signOutAuth(): Promise<void> {
  try {
    await fetch('/api/auth/signout', { method: 'POST' });
  } catch {
    // ignore network errors on sign out
  }
  memoryToken = null;
  currentUser = null;
  emit();
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  if (!memoryToken) {
    throw new Error('Sign in to continue.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${memoryToken}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(input, { ...init, headers });
  if (response.status === 401) {
    memoryToken = null;
    currentUser = null;
    emit();
  }
  return response;
}
