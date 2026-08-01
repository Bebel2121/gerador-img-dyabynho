import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schemas';
import { verifyPassword, normalizeUsername } from '@/server/crypto';
import { createSession } from '@/server/session';
import { checkRateLimit, getClientIp } from '@/server/rateLimit';

export async function POST(req: NextRequest) {
  // Protege contra força-bruta: no máximo 10 tentativas por IP a cada 5 minutos.
  const ip = getClientIp(req);
  const rate = checkRateLimit(`login:${ip}`, 10, 5 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMITED', message: 'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.' },
      { status: 429 }
    );
  }

  let body: { account?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  const account = typeof body.account === 'string' ? normalizeUsername(body.account) : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!account || !password) {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  let user;
  try {
    const rows = await db.select().from(users).where(eq(users.username, account)).limit(1);
    user = rows[0];
  } catch (err) {
    console.error('Erro ao consultar usuário no login:', err);
    return NextResponse.json({ error: 'SERVICE_UNAVAILABLE', message: 'Serviço temporariamente indisponível. Tente novamente.' }, { status: 503 });
  }

  if (!user || !user.active) {
    return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 });
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 });
  }

  await createSession(user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      displayName: user.displayName,
      credits: user.credits,
    },
  });
}
