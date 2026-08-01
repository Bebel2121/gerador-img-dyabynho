import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schemas';
import { requireAdmin } from '@/server/session';
import { hashPassword, normalizeUsername, generateId } from '@/server/crypto';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });

  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      role: users.role,
      credits: users.credits,
      active: users.active,
      email: users.email,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.role, 'client'))
    .orderBy(desc(users.createdAt));

  return NextResponse.json({ items: rows });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });

  let body: { username?: string; password?: string; displayName?: string; email?: string; initialCredits?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  const username = typeof body.username === 'string' ? normalizeUsername(body.username) : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const displayName = typeof body.displayName === 'string' && body.displayName.trim() ? body.displayName.trim() : username;
  const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim() : null;
  const initialCredits = typeof body.initialCredits === 'number' && body.initialCredits >= 0 ? Math.floor(body.initialCredits) : 0;

  if (!username || username.length < 3) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'Login deve ter ao menos 3 caracteres.' }, { status: 400 });
  }
  if (!password || password.length < 8) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'Senha deve ter ao menos 8 caracteres.' }, { status: 400 });
  }

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
  if (existing.length > 0) {
    return NextResponse.json({ error: 'ACCOUNT_ALREADY_EXISTS' }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const id = generateId('usr');

  await db.insert(users).values({
    id,
    username,
    passwordHash,
    role: 'client',
    displayName,
    credits: initialCredits,
    email,
  });

  return NextResponse.json({
    user: { id, username, displayName, role: 'client', credits: initialCredits, email },
  });
}
