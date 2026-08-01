import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/server/session';
import { getPackageById } from '@/server/credits';
import { createPaymentPreference } from '@/server/mercadopago';
import { db } from '@/db';
import { orders } from '@/db/schemas';
import { generateId } from '@/server/crypto';
import { checkRateLimit } from '@/server/rateLimit';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  // Evita flood de criação de preferências de pagamento pelo mesmo cliente.
  const rate = checkRateLimit(`checkout:${user.id}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'RATE_LIMITED', message: 'Muitas tentativas. Aguarde um momento.' }, { status: 429 });
  }

  let body: { packageId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  const pkg = typeof body.packageId === 'string' ? getPackageById(body.packageId) : undefined;
  if (!pkg) return NextResponse.json({ error: 'INVALID_INPUT', message: 'Pacote de moedas inválido.' }, { status: 400 });

  const orderId = generateId('ord');
  await db.insert(orders).values({
    id: orderId,
    userId: user.id,
    packageId: pkg.id,
    credits: pkg.credits,
    amountCents: pkg.priceCents,
    status: 'pending',
  });

  const origin = req.headers.get('origin') || new URL(req.url).origin;

  try {
    const preference = await createPaymentPreference({
      orderId,
      title: `GERADOR DYABYNHO — ${pkg.label}`,
      quantity: 1,
      unitPriceCents: pkg.priceCents,
      payerEmail: user.email ?? undefined,
      successUrl: `${origin}/painel?compra=sucesso`,
      failureUrl: `${origin}/painel?compra=falha`,
      pendingUrl: `${origin}/painel?compra=pendente`,
      notificationUrl: `${origin}/api/payments/webhook`,
    });

    await db.update(orders).set({ mpPreferenceId: preference.id, updatedAt: new Date() }).where(eq(orders.id, orderId));

    return NextResponse.json({ orderId, checkoutUrl: preference.initPoint });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Falha ao iniciar pagamento.';
    return NextResponse.json({ error: 'CHECKOUT_FAILED', message }, { status: 502 });
  }
}
