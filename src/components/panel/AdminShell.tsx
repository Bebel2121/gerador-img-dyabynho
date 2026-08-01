'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Users, Receipt, LogOut } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/admin', label: 'Clientes', icon: Users },
  { href: '/admin/pedidos', label: 'Pedidos', icon: Receipt },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen w-full grid-bg flex">
      <aside className="hidden md:flex md:w-64 flex-col border-r border-[var(--border)] bg-[var(--surface)] px-4 py-6">
        <div className="mb-8 px-2">
          <span className="text-xl font-extrabold tracking-widest neon-text" translate="no">
            DYABYNHO
          </span>
          <p className="text-xs text-[var(--muted)] mt-1">Painel Administrativo</p>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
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
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--muted)] hover:text-white hover:bg-white/5 mt-4"
        >
          <LogOut size={18} />
          Sair
        </button>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/60 backdrop-blur px-4 md:px-8 py-4 md:hidden">
          <span className="text-lg font-bold tracking-wide neon-text" translate="no">
            DYABYNHO ADMIN
          </span>
          <button onClick={handleLogout} className="text-[var(--muted)]" aria-label="Sair">
            <LogOut size={20} />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 md:py-8">{children}</main>
      </div>
    </div>
  );
}
