import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schemas';
import { requireAdmin } from '@/server/session';
import { creditCredits, debitCredits } from '@/server/credits';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });

  const { id } = await params;
  let body: { amount?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  const amount = typeof body.amount === 'number' ? Math.trunc(body.amount) : NaN;
  if (!amount || amount === 0) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'Informe uma quantidade de moedas diferente de zero.' }, { status: 400 });
  }

  const target = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1);
  if (target.length === 0) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  try {
    const newBalance =
      amount > 0
        ? await creditCredits(id, amount, 'admin_grant', admin.id)
        : await debitCredits(id, Math.abs(amount), 'admin_revoke', JSON.stringify({ by: admin.id }));

    return NextResponse.json({ credits: newBalance });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Falha ao ajustar moedas.';
    return NextResponse.json({ error: 'ADJUST_FAILED', message }, { status: 400 });
  }
}
