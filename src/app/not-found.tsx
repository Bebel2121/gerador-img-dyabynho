import Link from 'next/link';
import { ImageOff } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen w-full grid-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md neon-card p-8 text-center flex flex-col items-center gap-4">
        <ImageOff className="text-[var(--neon)]" size={44} />
        <h1 className="text-xl font-extrabold tracking-widest neon-text" translate="no">
          GERADOR DYABYNHO
        </h1>
        <p className="text-[var(--muted)] text-sm">Essa página não existe ou foi movida.</p>
        <Link href="/" className="neon-btn rounded-lg px-6 py-2.5 font-semibold text-white">
          Voltar ao início
        </Link>
      </div>
    </main>
  );
}
