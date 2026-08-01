'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Erro no painel admin:', error);
  }, [error]);

  return (
    <div className="max-w-lg mx-auto neon-card p-8 text-center flex flex-col items-center gap-4">
      <AlertTriangle className="text-[var(--neon)]" size={40} />
      <h2 className="text-lg font-bold">Não foi possível carregar esta seção</h2>
      <p className="text-[var(--muted)] text-sm">Nenhum dado de cliente foi perdido. Tente novamente.</p>
      <button onClick={reset} className="neon-btn rounded-lg px-6 py-2.5 font-semibold text-white">
        Tentar novamente
      </button>
    </div>
  );
}
