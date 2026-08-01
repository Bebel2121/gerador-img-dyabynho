import 'server-only';

/**
 * fetch com timeout via AbortController. Evita que uma chamada externa
 * pendurada (gateway de imagem, Mercado Pago, Resend) fique presa
 * indefinidamente e consuma recursos do servidor.
 */
export async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`A operação demorou mais que ${Math.round(timeoutMs / 1000)}s e foi cancelada.`);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}
