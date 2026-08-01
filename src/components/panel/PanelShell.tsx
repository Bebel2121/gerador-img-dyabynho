'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Image as ImageIcon, Wand2, Megaphone, GalleryHorizontal, Coins, LogOut, Menu, X } from 'lucide-react';
import type { SessionUser } from '@/server/session';

const NAV_ITEMS = [
  { href: '/painel', label: 'Gerar Imagem', icon: ImageIcon },
  { href: '/painel/editar', label: 'Editar Foto', icon: Wand2 },
  { href: '/painel/banner', label: 'Banner de Anúncio', icon: Megaphone },
  { href: '/painel/galeria', label: 'Galeria', icon: GalleryHorizontal },
  { href: '/painel/moedas', label: 'Comprar Moedas', icon: Coins },
];

export default function PanelShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen w-full grid-bg flex">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex md:w-64 flex-col border-r border-[var(--border)] bg-[var(--surface)] px-4 py-6">
        <SidebarContent pathname={pathname} onLogout={handleLogout} />
      </aside>

      {/* Sidebar mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-[var(--surface)] border-r border-[var(--border)] px-4 py-6">
            <div className="flex justify-end mb-2">
              <button onClick={() => setMobileOpen(false)} aria-label="Fechar menu">
                <X className="text-[var(--muted)]" size={20} />
              </button>
            </div>
            <SidebarContent pathname={pathname} onLogout={handleLogout} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/60 backdrop-blur px-4 md:px-8 py-4">
          <button className="md:hidden text-[var(--muted)]" onClick={() => setMobileOpen(true)} aria-label="Abrir menu">
            <Menu size={24} />
          </button>
          <h1 className="text-lg md:text-xl font-bold tracking-wide neon-text hidden md:block" translate="no">
            GERADOR DYABYNHO
          </h1>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-1.5">
              <Coins size={16} className="text-[var(--neon)]" />
              <span className="font-semibold" translate="no">{user.credits}</span>
              <span className="text-[var(--muted)] text-sm">moedas</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 md:py-8">{children}</main>
      </div>
    </div>
  );
}

function SidebarContent({ pathname, onLogout, onNavigate }: { pathname: string; onLogout: () => void; onNavigate?: () => void }) {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-8 px-2">
        <span className="text-xl font-extrabold tracking-widest neon-text" translate="no">
          DYABYNHO
        </span>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[var(--neon)]/15 text-white border border-[var(--border)] shadow-[0_0_16px_-4px_var(--neon-glow)]'
                  : 'text-[var(--muted)] hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={18} className={active ? 'text-[var(--neon)]' : ''} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={onLogout}
        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--muted)] hover:text-white hover:bg-white/5 mt-4"
      >
        <LogOut size={18} />
        Sair
      </button>
    </div>
  );
}
