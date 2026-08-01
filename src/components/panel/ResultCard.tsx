'use client';

import { Download, Loader2, ImageOff } from 'lucide-react';
import { useEffect, useState } from 'react';

export function ResultCard({
  loading,
  error,
  imageUrl,
  emptyHint,
}: {
  loading: boolean;
  error: string | null;
  imageUrl: string | null;
  emptyHint: string;
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!loading) {
      setElapsed(0);
      return;
    }
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [loading]);

  return (
    <div className="neon-card p-4 md:p-6 flex flex-col items-center justify-center min-h-[320px]">
      {loading && (
        <div className="flex flex-col items-center gap-3 text-[var(--muted)]">
          <Loader2 className="animate-spin text-[var(--neon)]" size={40} />
          <p>Gerando sua imagem... ({elapsed}s)</p>
          <p className="text-xs text-center max-w-xs">
            Isso costuma levar cerca de 30 a 60 segundos. Não saia desta página.
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-col items-center gap-3 text-center px-4">
          <ImageOff className="text-[var(--neon)]" size={40} />
          <p className="text-red-300 text-sm">{error}</p>
        </div>
      )}

      {!loading && !error && imageUrl && (
        <div className="w-full flex flex-col items-center gap-4">
          <img src={imageUrl} alt="Imagem gerada" className="max-h-[480px] w-auto rounded-lg neon-border" />
          <a
            href={imageUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="neon-btn flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Download size={16} />
            Baixar imagem
          </a>
          <p className="text-xs text-[var(--muted)]">Esta imagem também foi salva na sua galeria.</p>
        </div>
      )}

      {!loading && !error && !imageUrl && (
        <div className="flex flex-col items-center gap-2 text-center text-[var(--muted)] px-4">
          <ImageOff size={36} />
          <p className="text-sm">{emptyHint}</p>
        </div>
      )}
    </div>
  );
}
