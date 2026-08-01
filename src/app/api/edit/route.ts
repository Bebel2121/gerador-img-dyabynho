import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/server/session';
import { editImageFromPrompt } from '@/server/imageGen';
import { debitCredits, creditCredits, GENERATION_COST } from '@/server/credits';
import { db } from '@/db';
import { generations } from '@/db/schemas';
import { generateId } from '@/server/crypto';
import { checkRateLimit } from '@/server/rateLimit';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  const rate = checkRateLimit(`edit:${user.id}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMITED', message: 'Muitas edições em pouco tempo. Aguarde um instante e tente novamente.' },
      { status: 429 }
    );
  }

  let body: { prompt?: string; imageDataUri?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
  const imageDataUri = typeof body.imageDataUri === 'string' ? body.imageDataUri : '';

  if (!prompt || !imageDataUri.startsWith('data:image/png;base64,')) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'Envie uma imagem PNG e uma instrução de edição.' }, { status: 400 });
  }

  // Limite de 1 MiB no payload base64 (protege o gateway upstream).
  if (imageDataUri.length > 1_400_000) {
    return NextResponse.json({ error: 'IMAGE_TOO_LARGE', message: 'Imagem muito grande. Reduza o tamanho antes de enviar.' }, { status: 413 });
  }

  if (user.credits < GENERATION_COST) {
    return NextResponse.json({ error: 'INSUFFICIENT_CREDITS', message: 'Moedas insuficientes.' }, { status: 402 });
  }

  try {
    await debitCredits(user.id, GENERATION_COST, 'generation_spend', JSON.stringify({ tool: 'edit', prompt }));
  } catch {
    return NextResponse.json({ error: 'INSUFFICIENT_CREDITS', message: 'Moedas insuficientes.' }, { status: 402 });
  }

  try {
    const imageUrl = await editImageFromPrompt(imageDataUri, prompt);

    const id = generateId('gen');
    await db.insert(generations).values({
      id,
      userId: user.id,
      tool: 'edit',
      prompt,
      imageUrl,
      costCredits: GENERATION_COST,
    });

    return NextResponse.json({ id, imageUrl, creditsSpent: GENERATION_COST });
  } catch (err) {
    console.error('Falha ao editar imagem:', err);
    try {
      await creditCredits(user.id, GENERATION_COST, 'generation_refund', undefined, JSON.stringify({ prompt }));
    } catch (refundErr) {
      console.error('Falha crítica ao reembolsar moedas após erro de edição:', refundErr);
    }
    const message = err instanceof Error ? err.message : 'Falha ao editar imagem.';
    return NextResponse.json({ error: 'GENERATION_FAILED', message }, { status: 502 });
  }
}
