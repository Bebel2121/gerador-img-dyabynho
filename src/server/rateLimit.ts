import 'server-only';

// Rate limiting simples em memória (por isolate/processo). Suficiente para
// proteger contra flood/força-bruta em um painel de uso interno com poucos
// clientes; não requer infraestrutura externa (Redis/KV).
//
// Nota: em ambientes com múltiplas instâncias o limite é por-instância, não
// global — ainda assim reduz drasticamente o volume de abuso por IP/conta.

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

// Evita crescimento ilimitado do Map em processos de longa duração.
const MAX_BUCKETS = 5000;

function cleanupIfNeeded() {
  if (buckets.size <= MAX_BUCKETS) return;
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt < now) buckets.delete(key);
  }
}

/**
 * Verifica e consome uma tentativa do bucket identificado por `key`.
 * Retorna `{ allowed: false, retryAfterMs }` quando o limite foi excedido.
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    cleanupIfNeeded();
    return { allowed: true, retryAfterMs: 0 };
  }

  if (bucket.count >= limit) {
    return { allowed: false, retryAfterMs: bucket.resetAt - now };
  }

  bucket.count += 1;
  return { allowed: true, retryAfterMs: 0 };
}

export function getClientIp(req: Request): string {
  const headers = req.headers;
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return headers.get('cf-connecting-ip') || headers.get('x-real-ip') || 'unknown';
}
