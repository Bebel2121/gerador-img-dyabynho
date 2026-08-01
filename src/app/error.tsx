'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Erro na página:', error);
  }, [error]);

  return (
    <main className="min-h-screen w-full grid-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md neon-card p-8 text-center flex flex-col items-center gap-4">
        <AlertTriangle className="text-[var(--neon)]" size={44} />
        <h1 className="text-xl font-extrabold tracking-widest neon-text" translate="no">
          GERADOR DYABYNHO
        </h1>
        <p className="text-[var(--muted)] text-sm">
          Algo deu errado ao carregar esta página. Isso não afeta suas moedas ou imagens já geradas.
        </p>
        <button onClick={reset} className="neon-btn rounded-lg px-6 py-2.5 font-semibold text-white">
          Tentar novamente
        </button>
      </div>
    </main>
  );
}
