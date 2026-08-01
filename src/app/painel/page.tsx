'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ResultCard } from '@/components/panel/ResultCard';

const GENERATION_COST = 10;

export default function GerarImagemPage() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  async function handleGenerate() {
    if (!prompt.trim()) {
      setError('Descreva a imagem que deseja gerar.');
      return;
    }

    setLoading(true);
    setError(null);
    setImageUrl(null);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.message || 'Não foi possível gerar a imagem.');
        setLoading(false);
        return;
      }

      setImageUrl(json.imageUrl);
    } catch {
      setError('Falha de conexão. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="text-[var(--neon)]" size={22} />
          Gerar Imagem
        </h2>
        <p className="text-[var(--muted)] text-sm mt-1">
          Descreva qualquer imagem e a IA cria para você. Custo: {GENERATION_COST} moedas por imagem.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="neon-card p-4 md:p-6 space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--muted)] mb-2">
              Descreva a imagem
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={8}
              className="w-full rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] px-4 py-3 text-white outline-none focus:border-[var(--neon)] transition-colors resize-none"
              placeholder="Ex: Um leão futurista de armadura dourada em uma cidade cyberpunk à noite, estilo cinematográfico"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading}
            className="neon-btn w-full rounded-lg py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Gerando...' : `Gerar imagem (${GENERATION_COST} moedas)`}
          </button>
        </div>

        <ResultCard loading={loading} error={error} imageUrl={imageUrl} emptyHint="Sua imagem gerada aparecerá aqui." />
      </div>
    </div>
  );
}
