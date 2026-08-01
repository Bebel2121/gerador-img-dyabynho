'use client';

import { useState } from 'react';
import { Coins, Loader2 } from 'lucide-react';

const PACKAGES = [
  { id: 'pack_100', credits: 100, priceLabel: 'R$ 22,00' },
  { id: 'pack_350', credits: 350, priceLabel: 'R$ 55,00' },
  { id: 'pack_500', credits: 500, priceLabel: 'R$ 90,00' },
  { id: 'pack_1000', credits: 1000, priceLabel: 'R$ 250,00' },
];

export default function MoedasPage() {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleBuy(packageId: string) {
    setLoadingId(packageId);
    setError(null);

    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packageId }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.message || 'Não foi possível iniciar o pagamento. Fale com o administrador.');
        setLoadingId(null);
        return;
      }

      window.location.href = json.checkoutUrl;
    } catch {
      setError('Falha de conexão. Tente novamente.');
      setLoadingId(null);
    }
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Coins className="text-[var(--neon)]" size={22} />
          Comprar Moedas
        </h2>
        <p className="text-[var(--muted)] text-sm mt-1">Pagamento seguro via Mercado Pago.</p>
      </div>

      {error && (
        <div className="rounded-lg border border-[var(--neon)]/40 bg-[var(--neon)]/10 px-4 py-3 text-sm text-red-300 mb-6">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {PACKAGES.map((pkg) => (
          <div key={pkg.id} className="neon-card p-6 flex flex-col items-center text-center">
            <Coins className="text-[var(--neon)] mb-3" size={28} />
            <p className="text-2xl font-extrabold" translate="no">{pkg.credits}</p>
            <p className="text-xs text-[var(--muted)] mb-4">moedas</p>
            <p className="text-lg font-semibold mb-4" translate="no">{pkg.priceLabel}</p>
            <button
              onClick={() => handleBuy(pkg.id)}
              disabled={loadingId !== null}
              className="neon-btn w-full rounded-lg py-2.5 font-semibold text-white disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loadingId === pkg.id ? <Loader2 className="animate-spin" size={16} /> : null}
              Comprar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
