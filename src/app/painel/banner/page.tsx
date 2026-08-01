'use client';

import { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { ResultCard } from '@/components/panel/ResultCard';

const GENERATION_COST = 10;

export default function BannerPage() {
  const [theme, setTheme] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [cta, setCta] = useState('');
  const [style, setStyle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  async function handleGenerate() {
    if (!theme.trim() || !title.trim()) {
      setError('Informe o tema e o título do banner.');
      return;
    }

    setLoading(true);
    setError(null);
    setImageUrl(null);

    try {
      const res = await fetch('/api/banner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, title, subtitle, cta, style }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.message || 'Não foi possível gerar o banner.');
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
          <Megaphone className="text-[var(--neon)]" size={22} />
          Banner de Anúncio
        </h2>
        <p className="text-[var(--muted)] text-sm mt-1">
          Crie banners publicitários profissionais. Custo: {GENERATION_COST} moedas por banner.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="neon-card p-4 md:p-6 space-y-4">
          <Field label="Tema do anúncio" value={theme} onChange={setTheme} placeholder="Ex: Promoção de hambúrguer artesanal" />
          <Field label="Título principal" value={title} onChange={setTitle} placeholder="Ex: SUPER PROMOÇÃO" />
          <Field label="Subtítulo (opcional)" value={subtitle} onChange={setSubtitle} placeholder="Ex: Só até domingo" />
          <Field label="Chamada para ação (opcional)" value={cta} onChange={setCta} placeholder="Ex: Peça agora" />
          <Field label="Estilo visual (opcional)" value={style} onChange={setStyle} placeholder="Ex: cores vibrantes, moderno, fundo escuro" />

          <button
            onClick={handleGenerate}
            disabled={loading}
            className="neon-btn w-full rounded-lg py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Gerando...' : `Gerar banner (${GENERATION_COST} moedas)`}
          </button>
        </div>

        <ResultCard loading={loading} error={error} imageUrl={imageUrl} emptyHint="Seu banner aparecerá aqui." />
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wider text-[var(--muted)] mb-1.5">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] px-4 py-2.5 text-white outline-none focus:border-[var(--neon)] transition-colors"
      />
    </div>
  );
}
