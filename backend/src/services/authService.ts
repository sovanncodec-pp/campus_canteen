import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { eq } from 'drizzle-orm';
import { db } from '../../../src/db/index.ts';
import { users } from '../../../src/db/schema.ts';
import { HttpError } from '../middleware/errorHandler.ts';
import type { AccountType } from '../models/types.ts';
import { isConfiguredAdminEmail } from './userService.ts';

const scryptAsync = promisify(scryptCallback) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EPHEMERAL_FALLBACK_SECRET = randomBytes(32).toString('hex');

function getSigningSecret(): string {
  const configured = process.env['SESSION_SECRET']?.trim();
  return configured || EPHEMERAL_FALLBACK_SECRET;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = await scryptAsync(password, salt, 64);
  return `scrypt:${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const expected = Buffer.from(expectedHex, 'hex');
    const actual = await scryptAsync(password, salt, expected.length);
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

interface SessionPayload {
  sub: number;
  email: string;
  exp: number;
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64').toString('utf8');
}

function signHmac(data: string): string {
  return toBase64Url(
    createHmac('sha256', getSigningSecret()).update(data).digest(),
  );
}

export function signSessionToken(user: { id: number; email: string }): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const signature = signHmac(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;
  const expectedSig = signHmac(encoded);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(encoded)) as Partial<SessionPayload>;
    if (
      typeof parsed.sub !== 'number' ||
      !Number.isInteger(parsed.sub) ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: parsed.sub, email: parsed.email, exp: parsed.exp };
  } catch {
    return null;
  }
}

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  campusId: string;
  accountType: AccountType;
}

export async function getUserById(userId: number): Promise<AuthenticatedUser | null> {
  try {
    const [row] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        campusId: users.campusId,
        accountType: users.accountType,
        suspended: users.suspended,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!row) return null;
    if (row.suspended) {
      throw new HttpError(403, 'This account is currently suspended.');
    }
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      campusId: row.campusId,
      accountType: row.accountType as AccountType,
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to look up user session:', error);
    throw new Error('Could not verify your account. Please try again later.', { cause: error });
  }
}

export async function signUpUser(input: {
  name: unknown;
  email: unknown;
  password: unknown;
  campusId?: unknown;
}): Promise<{ token: string; user: AuthenticatedUser }> {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const campusId = typeof input.campusId === 'string' ? input.campusId.trim() : '';

  if (!name || name.length > 80) {
    throw new HttpError(400, 'Enter your full name (1–80 characters).');
  }
  if (!EMAIL_REGEX.test(email) || email.length > 160) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  if (password.length < 6 || password.length > 128) {
    throw new HttpError(400, 'Use a password between 6 and 128 characters.');
  }
  if (campusId.length > 40) {
    throw new HttpError(400, 'Campus ID must be 40 characters or fewer.');
  }

  try {
    const [existing] = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      throw new HttpError(409, 'An account with this email already exists. Please sign in.');
    }

    const passwordHash = await hashPassword(password);
    const shouldBeAdmin = isConfiguredAdminEmail(email);

    const [created] = await db
      .insert(users)
      .values({
        uid: `local_${randomBytes(16).toString('hex')}`,
        email,
        name,
        passwordHash,
        campusId,
        accountType: shouldBeAdmin ? 'admin' : 'guest',
        suspended: false,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        campusId: users.campusId,
        accountType: users.accountType,
      });

    const user: AuthenticatedUser = {
      id: created.id,
      name: created.name,
      email: created.email,
      campusId: created.campusId,
      accountType: created.accountType as AccountType,
    };
    return { token: signSessionToken(user), user };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to create user account:', error);
    throw new Error('Could not create your account. Please try again later.', { cause: error });
  }
}

export async function signInUser(input: {
  email: unknown;
  password: unknown;
}): Promise<{ token: string; user: AuthenticatedUser }> {
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!EMAIL_REGEX.test(email) || !password) {
    throw new HttpError(400, 'Enter your email address and password.');
  }

  try {
    const [row] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        passwordHash: users.passwordHash,
        campusId: users.campusId,
        accountType: users.accountType,
        suspended: users.suspended,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!row || !row.passwordHash) {
      throw new HttpError(401, 'Incorrect email or password.');
    }

    const ok = await verifyPassword(password, row.passwordHash);
    if (!ok) {
      throw new HttpError(401, 'Incorrect email or password.');
    }

    if (row.suspended) {
      throw new HttpError(403, 'This account is currently suspended.');
    }

    let accountType = row.accountType as AccountType;
    if (isConfiguredAdminEmail(row.email) && accountType !== 'admin') {
      await db
        .update(users)
        .set({ accountType: 'admin', updatedAt: new Date() })
        .where(eq(users.id, row.id));
      accountType = 'admin';
    }

    const user: AuthenticatedUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      campusId: row.campusId,
      accountType,
    };
    return { token: signSessionToken(user), user };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Failed to sign in user:', error);
    throw new Error('Could not sign you in. Please try again later.', { cause: error });
  }
}
