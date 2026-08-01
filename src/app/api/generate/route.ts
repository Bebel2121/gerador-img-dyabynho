import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/server/session';
import { generateImageFromPrompt } from '@/server/imageGen';
import { debitCredits, creditCredits, GENERATION_COST } from '@/server/credits';
import { db } from '@/db';
import { generations } from '@/db/schemas';
import { generateId } from '@/server/crypto';
import { checkRateLimit } from '@/server/rateLimit';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  // No máximo 8 gerações por minuto por usuário (evita flood/abuso de créditos e do gateway externo).
  const rate = checkRateLimit(`generate:${user.id}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMITED', message: 'Muitas gerações em pouco tempo. Aguarde um instante e tente novamente.' },
      { status: 429 }
    );
  }

  let body: { prompt?: string; size?: '1024x1024' | '1536x1024' | '1024x1536' };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
  if (!prompt) return NextResponse.json({ error: 'INVALID_INPUT', message: 'Descreva a imagem que deseja gerar.' }, { status: 400 });

  if (user.credits < GENERATION_COST) {
    return NextResponse.json({ error: 'INSUFFICIENT_CREDITS', message: 'Moedas insuficientes.' }, { status: 402 });
  }

  try {
    await debitCredits(user.id, GENERATION_COST, 'generation_spend', JSON.stringify({ tool: 'generate', prompt }));
  } catch {
    return NextResponse.json({ error: 'INSUFFICIENT_CREDITS', message: 'Moedas insuficientes.' }, { status: 402 });
  }

  try {
    const imageUrl = await generateImageFromPrompt(prompt, body.size ?? '1024x1024');

    const id = generateId('gen');
    await db.insert(generations).values({
      id,
      userId: user.id,
      tool: 'generate',
      prompt,
      imageUrl,
      costCredits: GENERATION_COST,
    });

    return NextResponse.json({ id, imageUrl, creditsSpent: GENERATION_COST });
  } catch (err) {
    console.error('Falha ao gerar imagem:', err);
    // Falha na geração: devolve as moedas debitadas. Se o reembolso falhar,
    // registramos o erro mas ainda avisamos o cliente sobre a falha original.
    try {
      await creditCredits(user.id, GENERATION_COST, 'generation_refund', undefined, JSON.stringify({ prompt }));
    } catch (refundErr) {
      console.error('Falha crítica ao reembolsar moedas após erro de geração:', refundErr);
    }
    const message = err instanceof Error ? err.message : 'Falha ao gerar imagem.';
    return NextResponse.json({ error: 'GENERATION_FAILED', message }, { status: 502 });
  }
}
