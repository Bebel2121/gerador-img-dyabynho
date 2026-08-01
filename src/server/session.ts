import 'server-only';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { sessions, users } from '@/db/schemas';
import { generateId, generateToken } from './crypto';

const SESSION_COOKIE = 'dyabynho_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias

export type SessionUser = {
  id: string;
  username: string;
  role: 'admin' | 'client';
  displayName: string;
  credits: number;
  active: boolean;
  email: string | null;
};

export async function createSession(userId: string): Promise<void> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    id: token,
    userId,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await db
    .select({
      sessionExpiresAt: sessions.expiresAt,
      id: users.id,
      username: users.username,
      role: users.role,
      displayName: users.displayName,
      credits: users.credits,
      active: users.active,
      email: users.email,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.id, token))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  if (row.sessionExpiresAt.getTime() < Date.now()) {
    await db.delete(sessions).where(eq(sessions.id, token));
    return null;
  }
  if (!row.active) return null;

  return {
    id: row.id,
    username: row.username,
    role: row.role as 'admin' | 'client',
    displayName: row.displayName,
    credits: row.credits,
    active: row.active,
    email: row.email,
  };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.id, token));
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function requireAdmin(): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') return null;
  return user;
}

export { generateId };
