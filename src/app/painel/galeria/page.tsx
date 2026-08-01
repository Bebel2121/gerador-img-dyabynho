'use client';

import { useEffect, useState } from 'react';
import { GalleryHorizontal, Download, Loader2 } from 'lucide-react';

type GalleryItem = {
  id: string;
  tool: string;
  prompt: string;
  imageUrl: string;
  costCredits: number;
  createdAt: string;
};

const TOOL_LABELS: Record<string, string> = {
  generate: 'Imagem gerada',
  edit: 'Foto editada',
  banner: 'Banner de anúncio',
};

export default function GaleriaPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/gallery')
      .then((r) => r.json())
      .then((json) => setItems(json.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <GalleryHorizontal className="text-[var(--neon)]" size={22} />
          Galeria
        </h2>
        <p className="text-[var(--muted)] text-sm mt-1">Todas as imagens que você já gerou.</p>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20 text-[var(--muted)]">
          <Loader2 className="animate-spin mr-2" size={20} />
          Carregando galeria...
        </div>
      )}

      {!loading && items.length === 0 && (
        <div className="neon-card p-10 text-center text-[var(--muted)]">
          Você ainda não gerou nenhuma imagem.
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <div key={item.id} className="neon-card overflow-hidden group relative">
              <img src={item.imageUrl} alt={item.prompt} className="w-full h-48 object-cover" />
              <div className="p-3">
                <p className="text-xs text-[var(--neon)] font-medium">{TOOL_LABELS[item.tool] || item.tool}</p>
                <p className="text-xs text-[var(--muted)] mt-1 line-clamp-2">{item.prompt}</p>
              </div>
              <a
                href={item.imageUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="absolute top-2 right-2 rounded-full bg-black/70 p-2 opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Baixar imagem"
              >
                <Download size={16} className="text-white" />
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
