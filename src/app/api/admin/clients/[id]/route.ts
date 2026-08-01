import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users, sessions } from '@/db/schemas';
import { requireAdmin } from '@/server/session';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });

  const { id } = await params;
  let body: { active?: boolean; displayName?: string; email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  const patch: Partial<{ active: boolean; displayName: string; email: string | null; updatedAt: Date }> = {
    updatedAt: new Date(),
  };
  if (typeof body.active === 'boolean') patch.active = body.active;
  if (typeof body.displayName === 'string' && body.displayName.trim()) patch.displayName = body.displayName.trim();
  if (typeof body.email === 'string') patch.email = body.email.trim() || null;

  const result = await db
    .update(users)
    .set(patch)
    .where(eq(users.id, id))
    .returning({ id: users.id, username: users.username, active: users.active, displayName: users.displayName, credits: users.credits, email: users.email });

  if (result.length === 0) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  // Ao desativar o acesso, encerra imediatamente todas as sessões já logadas desse cliente.
  if (patch.active === false) {
    await db.delete(sessions).where(eq(sessions.userId, id));
  }

  return NextResponse.json({ user: result[0] });
}
