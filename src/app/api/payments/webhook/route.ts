import { NextRequest, NextResponse } from 'next/server';
import { eq, ne, and } from 'drizzle-orm';
import { db } from '@/db';
import { orders, users } from '@/db/schemas';
import { fetchPayment } from '@/server/mercadopago';
import { creditCredits } from '@/server/credits';
import { sendPurchaseConfirmationEmail } from '@/server/email';
import { checkRateLimit, getClientIp } from '@/server/rateLimit';

async function extractPaymentId(req: NextRequest): Promise<string | null> {
  const url = new URL(req.url);
  const queryId = url.searchParams.get('data.id') || url.searchParams.get('id');
  const topic = url.searchParams.get('type') || url.searchParams.get('topic');

  if (queryId && (!topic || topic === 'payment')) {
    return queryId;
  }

  try {
    const body = (await req.json()) as { type?: string; action?: string; data?: { id?: string | number } };
    if (body?.data?.id && (!body.type || body.type === 'payment')) {
      return String(body.data.id);
    }
  } catch {
    // corpo vazio ou não-JSON: segue com o que já foi lido da query
  }

  return null;
}

export async function POST(req: NextRequest) {
  // Protege o endpoint público contra flood: no máximo 60 notificações por minuto por IP.
  const ip = getClientIp(req);
  const rate = checkRateLimit(`webhook:${ip}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  try {
    const paymentId = await extractPaymentId(req);
    if (!paymentId) {
      // Evento não relacionado a pagamento (ex: merchant_order) — confirma recebimento sem processar.
      return NextResponse.json({ ok: true });
    }

    let payment;
    try {
      payment = await fetchPayment(paymentId);
    } catch (err) {
      console.error('Webhook Mercado Pago: falha ao consultar pagamento', err);
      // Retorna 200 para o MP não ficar reenviando indefinidamente uma falha
      // que pode ser nossa (ex: token inválido); o log acima permite investigar.
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const orderId = payment.externalReference;
    if (!orderId) return NextResponse.json({ ok: true });

    const rows = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    const order = rows[0];
    if (!order) return NextResponse.json({ ok: true });

    // Idempotência atômica: só processa a aprovação se o pedido ainda não
    // estiver aprovado. O UPDATE condicional evita creditar em duplicidade
    // caso o Mercado Pago envie a mesma notificação mais de uma vez em paralelo.
    if (payment.status === 'approved') {
      const updated = await db
        .update(orders)
        .set({ status: 'approved', mpPaymentId: payment.id, updatedAt: new Date() })
        .where(and(eq(orders.id, orderId), ne(orders.status, 'approved')))
        .returning({ id: orders.id });

      if (updated.length === 0) {
        // Já havia sido aprovado por outra notificação concorrente: nada a fazer.
        return NextResponse.json({ ok: true });
      }

      const newBalance = await creditCredits(order.userId, order.credits, 'purchase', undefined, JSON.stringify({ orderId, mpPaymentId: payment.id }));
      void newBalance;

      const userRows = await db.select().from(users).where(eq(users.id, order.userId)).limit(1);
      const buyer = userRows[0];
      const recipientEmail = buyer?.email || payment.payerEmail;

      if (recipientEmail) {
        try {
          await sendPurchaseConfirmationEmail({
            to: recipientEmail,
            customerName: buyer?.displayName || 'Cliente',
            packageLabel: `${order.credits} moedas`,
            credits: order.credits,
            amountCents: order.amountCents,
          });
          await db.update(orders).set({ emailSent: 1 }).where(eq(orders.id, orderId));
        } catch (err) {
          console.error('Webhook Mercado Pago: falha ao enviar e-mail de confirmação', err);
        }
      }
    } else if (order.status !== 'approved' && (payment.status === 'rejected' || payment.status === 'cancelled')) {
      await db
        .update(orders)
        .set({ status: payment.status, mpPaymentId: payment.id, updatedAt: new Date() })
        .where(eq(orders.id, orderId));
    } else if (order.status !== 'approved') {
      await db
        .update(orders)
        .set({ status: 'pending', mpPaymentId: payment.id, updatedAt: new Date() })
        .where(eq(orders.id, orderId));
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    // Nunca deixa o webhook derrubar com 500 não tratado: registra o erro e
    // devolve 200 para evitar reenvio agressivo do Mercado Pago em loop.
    console.error('Erro inesperado no webhook do Mercado Pago:', err);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}

export async function GET(req: NextRequest) {
  // Mercado Pago às vezes testa o endpoint com GET; responde 200 sem efeito.
  return POST(req);
}
