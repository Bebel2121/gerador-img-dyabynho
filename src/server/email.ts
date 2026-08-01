import 'server-only';
import { fetchWithTimeout } from './fetchWithTimeout';

// Envio de e-mail transacional via Resend (API HTTP simples, sem SDK nativo).

const EMAIL_TIMEOUT_MS = 10_000;

export async function sendPurchaseConfirmationEmail(input: {
  to: string;
  customerName: string;
  packageLabel: string;
  credits: number;
  amountCents: number;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromAddress = process.env.RESEND_FROM_EMAIL || 'GERADOR DYABYNHO <onboarding@resend.dev>';

  if (!apiKey) {
    // Sem chave configurada: não bloqueia o crédito das moedas, apenas registra que o e-mail não foi enviado.
    console.warn('RESEND_API_KEY não configurado — e-mail de confirmação não enviado.');
    return;
  }

  const amountFormatted = (input.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const html = `
    <div style="background:#0a0a0b;padding:32px;font-family:Arial,sans-serif;color:#f5f5f5;">
      <h1 style="color:#ff173d;letter-spacing:1px;">GERADOR DYABYNHO</h1>
      <p>Olá, ${input.customerName}!</p>
      <p>Sua compra foi <strong style="color:#ff173d;">aprovada</strong> com sucesso.</p>
      <table style="margin-top:16px;border-collapse:collapse;width:100%;max-width:420px;">
        <tr><td style="padding:8px 0;color:#9a9aa2;">Pacote</td><td style="padding:8px 0;text-align:right;">${input.packageLabel}</td></tr>
        <tr><td style="padding:8px 0;color:#9a9aa2;">Moedas creditadas</td><td style="padding:8px 0;text-align:right;">${input.credits}</td></tr>
        <tr><td style="padding:8px 0;color:#9a9aa2;">Valor pago</td><td style="padding:8px 0;text-align:right;">${amountFormatted}</td></tr>
      </table>
      <p style="margin-top:24px;">As moedas já estão disponíveis na sua conta. Bom uso!</p>
    </div>
  `;

  // Nunca deixa uma falha de e-mail (rede, timeout, API fora do ar) propagar
  // como exceção — o crédito de moedas do cliente não pode depender disso.
  try {
    const res = await fetchWithTimeout(
      'https://api.resend.com/emails',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [input.to],
          subject: 'Compra aprovada — GERADOR DYABYNHO',
          html,
        }),
      },
      EMAIL_TIMEOUT_MS
    );

    if (!res.ok) {
      const text = await res.text();
      console.error('Falha ao enviar e-mail via Resend:', res.status, text.slice(0, 300));
    }
  } catch (err) {
    console.error('Erro ao enviar e-mail de confirmação (não bloqueia o crédito de moedas):', err);
  }
}
