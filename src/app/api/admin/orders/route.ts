import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { orders, users } from '@/db/schemas';
import { requireAdmin } from '@/server/session';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });

  const rows = await db
    .select({
      id: orders.id,
      packageId: orders.packageId,
      credits: orders.credits,
      amountCents: orders.amountCents,
      status: orders.status,
      createdAt: orders.createdAt,
      username: users.username,
      displayName: users.displayName,
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt))
    .limit(200);

  return NextResponse.json({ items: rows });
}
