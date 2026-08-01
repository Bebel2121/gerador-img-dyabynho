import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/server/session';
import { generateImageFromPrompt } from '@/server/imageGen';
import { debitCredits, creditCredits, GENERATION_COST } from '@/server/credits';
import { db } from '@/db';
import { generations } from '@/db/schemas';
import { generateId } from '@/server/crypto';
import { checkRateLimit } from '@/server/rateLimit';

function buildBannerPrompt(input: { theme: string; title: string; subtitle?: string; cta?: string; style?: string }): string {
  const parts = [
    `Banner de anúncio publicitário profissional para: ${input.theme}.`,
    `Título em destaque no banner: "${input.title}".`,
  ];
  if (input.subtitle) parts.push(`Subtítulo/texto de apoio: "${input.subtitle}".`);
  if (input.cta) parts.push(`Botão ou selo de chamada para ação com o texto: "${input.cta}".`);
  parts.push(
    `Estilo visual: ${input.style || 'moderno, comercial, cores vibrantes, alto contraste, composição limpa'}.`,
    'Formato de banner horizontal para redes sociais/anúncio digital, tipografia legível e bem posicionada, sem elementos cortados, qualidade profissional de agência de publicidade.'
  );
  return parts.join(' ');
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  const rate = checkRateLimit(`banner:${user.id}`, 8, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMITED', message: 'Muitos banners em pouco tempo. Aguarde um instante e tente novamente.' },
      { status: 429 }
    );
  }

  let body: { theme?: string; title?: string; subtitle?: string; cta?: string; style?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  const theme = typeof body.theme === 'string' ? body.theme.trim().slice(0, 500) : '';
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 200) : '';

  if (!theme || !title) {
    return NextResponse.json({ error: 'INVALID_INPUT', message: 'Informe o tema e o título do banner.' }, { status: 400 });
  }

  if (user.credits < GENERATION_COST) {
    return NextResponse.json({ error: 'INSUFFICIENT_CREDITS', message: 'Moedas insuficientes.' }, { status: 402 });
  }

  const prompt = buildBannerPrompt({
    theme,
    title,
    subtitle: body.subtitle?.trim().slice(0, 200),
    cta: body.cta?.trim().slice(0, 100),
    style: body.style?.trim().slice(0, 200),
  });

  try {
    await debitCredits(user.id, GENERATION_COST, 'generation_spend', JSON.stringify({ tool: 'banner', prompt }));
  } catch {
    return NextResponse.json({ error: 'INSUFFICIENT_CREDITS', message: 'Moedas insuficientes.' }, { status: 402 });
  }

  try {
    const imageUrl = await generateImageFromPrompt(prompt, '1536x1024');

    const id = generateId('gen');
    await db.insert(generations).values({
      id,
      userId: user.id,
      tool: 'banner',
      prompt,
      imageUrl,
      costCredits: GENERATION_COST,
    });

    return NextResponse.json({ id, imageUrl, creditsSpent: GENERATION_COST });
  } catch (err) {
    console.error('Falha ao gerar banner:', err);
    try {
      await creditCredits(user.id, GENERATION_COST, 'generation_refund', undefined, JSON.stringify({ prompt }));
    } catch (refundErr) {
      console.error('Falha crítica ao reembolsar moedas após erro de banner:', refundErr);
    }
    const message = err instanceof Error ? err.message : 'Falha ao gerar banner.';
    return NextResponse.json({ error: 'GENERATION_FAILED', message }, { status: 502 });
  }
}
