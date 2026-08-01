import 'server-only';
import { fetchWithTimeout } from './fetchWithTimeout';

// Integração com Mercado Pago (Checkout Pro) via REST direta (sem SDK nativo,
// compatível com Cloudflare Workers).

const MP_API_BASE = 'https://api.mercadopago.com';
const MP_TIMEOUT_MS = 15_000;

function getAccessToken(): string {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token) {
    throw new Error('MERCADOPAGO_ACCESS_TOKEN não configurado.');
  }
  return token;
}

export type CreatePreferenceInput = {
  orderId: string;
  title: string;
  quantity: number;
  unitPriceCents: number;
  payerEmail?: string;
  successUrl: string;
  failureUrl: string;
  pendingUrl: string;
  notificationUrl: string;
};

export async function createPaymentPreference(input: CreatePreferenceInput): Promise<{ id: string; initPoint: string }> {
  const accessToken = getAccessToken();

  // O Mercado Pago exige back_urls públicas (https, não localhost) para usar auto_return.
  // Em ambiente local/dev sem domínio público, omitimos auto_return para não quebrar o checkout.
  const hasPublicSuccessUrl = /^https:\/\//.test(input.successUrl) && !input.successUrl.includes('localhost');

  const body: Record<string, unknown> = {
    items: [
      {
        title: input.title,
        quantity: input.quantity,
        currency_id: 'BRL',
        unit_price: input.unitPriceCents / 100,
      },
    ],
    payer: input.payerEmail ? { email: input.payerEmail } : undefined,
    external_reference: input.orderId,
    back_urls: {
      success: input.successUrl,
      failure: input.failureUrl,
      pending: input.pendingUrl,
    },
    notification_url: input.notificationUrl,
  };

  if (hasPublicSuccessUrl) {
    body.auto_return = 'approved';
  }

  const res = await fetchWithTimeout(
    `${MP_API_BASE}/checkout/preferences`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(body),
    },
    MP_TIMEOUT_MS
  );

  const json = (await res.json()) as { id?: string; init_point?: string; message?: string };
  if (!res.ok || !json.id || !json.init_point) {
    throw new Error(`Falha ao criar preferência Mercado Pago: ${json.message || res.status}`);
  }

  return { id: json.id, initPoint: json.init_point };
}

export type MpPaymentInfo = {
  id: string;
  status: string; // 'approved' | 'pending' | 'rejected' | ...
  externalReference: string | null;
  payerEmail: string | null;
};

export async function fetchPayment(paymentId: string): Promise<MpPaymentInfo> {
  const accessToken = getAccessToken();

  const res = await fetchWithTimeout(
    `${MP_API_BASE}/v1/payments/${paymentId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
    MP_TIMEOUT_MS
  );

  const json = (await res.json()) as {
    id: number;
    status: string;
    external_reference?: string;
    payer?: { email?: string };
    message?: string;
  };

  if (!res.ok) {
    throw new Error(`Falha ao consultar pagamento Mercado Pago: ${json.message || res.status}`);
  }

  return {
    id: String(json.id),
    status: json.status,
    externalReference: json.external_reference ?? null,
    payerEmail: json.payer?.email ?? null,
  };
}
