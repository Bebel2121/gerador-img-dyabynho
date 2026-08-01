'use client';

import { useState, useRef } from 'react';
import { Wand2, Upload } from 'lucide-react';
import { ResultCard } from '@/components/panel/ResultCard';
import { fileToCompressedPngDataUri } from '@/lib/imageClient';

const GENERATION_COST = 10;

export default function EditarFotoPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDataUri, setImageDataUri] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [processingUpload, setProcessingUpload] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setProcessingUpload(true);
    try {
      const dataUri = await fileToCompressedPngDataUri(file);
      setImageDataUri(dataUri);
      setPreviewUrl(dataUri);
    } catch {
      setError('Não foi possível processar essa imagem. Tente outro arquivo.');
    } finally {
      setProcessingUpload(false);
    }
  }

  async function handleEdit() {
    if (!imageDataUri) {
      setError('Envie uma foto para editar.');
      return;
    }
    if (!prompt.trim()) {
      setError('Descreva a edição que deseja aplicar.');
      return;
    }

    setLoading(true);
    setError(null);
    setResultUrl(null);

    try {
      const res = await fetch('/api/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUri, prompt }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.message || 'Não foi possível editar a imagem.');
        setLoading(false);
        return;
      }

      setResultUrl(json.imageUrl);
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
          <Wand2 className="text-[var(--neon)]" size={22} />
          Editar Foto
        </h2>
        <p className="text-[var(--muted)] text-sm mt-1">
          Envie uma foto e descreva a alteração desejada. Custo: {GENERATION_COST} moedas por edição.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="neon-card p-4 md:p-6 space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--muted)] mb-2">Foto original</label>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface-alt)] py-6 flex flex-col items-center gap-2 text-[var(--muted)] hover:border-[var(--neon)] transition-colors"
            >
              <Upload size={22} />
              <span className="text-sm">{processingUpload ? 'Processando...' : 'Clique para enviar uma foto'}</span>
            </button>
            {previewUrl && (
              <img src={previewUrl} alt="Prévia" className="mt-3 max-h-48 rounded-lg neon-border mx-auto" />
            )}
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--muted)] mb-2">
              O que deseja alterar?
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={5}
              className="w-full rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] px-4 py-3 text-white outline-none focus:border-[var(--neon)] transition-colors resize-none"
              placeholder="Ex: Trocar o fundo por uma praia ao pôr do sol, manter a pessoa igual"
            />
          </div>

          <button
            onClick={handleEdit}
            disabled={loading || processingUpload}
            className="neon-btn w-full rounded-lg py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Editando...' : `Editar foto (${GENERATION_COST} moedas)`}
          </button>
        </div>

        <ResultCard loading={loading} error={error} imageUrl={resultUrl} emptyHint="Sua foto editada aparecerá aqui." />
      </div>
    </div>
  );
}
