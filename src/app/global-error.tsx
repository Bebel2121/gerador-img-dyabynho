'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Erro não tratado na aplicação:', error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body style={{ background: '#060607', color: '#f5f5f5', margin: 0 }}>
        <main
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            padding: '24px',
            textAlign: 'center',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <AlertTriangle color="#ff173d" size={44} />
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '0.05em' }}>
            GERADOR DYABYNHO
          </h1>
          <p style={{ color: '#9a9aa2', maxWidth: 420 }}>
            Algo deu errado ao carregar esta página. Você pode tentar novamente.
          </p>
          <button
            onClick={reset}
            style={{
              background: 'linear-gradient(180deg, #ff2748 0%, #c9102c 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              padding: '12px 24px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Tentar novamente
          </button>
        </main>
      </body>
    </html>
  );
}
