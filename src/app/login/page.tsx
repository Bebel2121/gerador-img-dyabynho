'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account, password }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error === 'INVALID_CREDENTIALS' ? 'Login ou senha incorretos.' : 'Não foi possível entrar. Tente novamente.');
        setLoading(false);
        return;
      }

      setSuccess(true);
      const destination = json.user.role === 'admin' ? '/admin' : '/painel';
      setTimeout(() => {
        router.push(destination);
        router.refresh();
      }, 1200);
    } catch {
      setError('Falha de conexão. Tente novamente.');
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen w-full grid-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md neon-card p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold tracking-widest neon-text" translate="no">
            GERADOR DYABYNHO
          </h1>
          <p className="text-[var(--muted)] mt-2 text-sm">Painel de geração de imagens por IA</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--muted)] mb-1.5">Login</label>
            <input
              type="text"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="w-full rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] px-4 py-3 text-white outline-none focus:border-[var(--neon)] transition-colors"
              placeholder="seu.login"
              autoComplete="username"
              disabled={success}
              required
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[var(--muted)] mb-1.5">Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] px-4 py-3 text-white outline-none focus:border-[var(--neon)] transition-colors"
              placeholder="••••••••"
              autoComplete="current-password"
              disabled={success}
              required
            />
          </div>

          {error && (
            <div className="rounded-lg border border-[var(--neon)]/40 bg-[var(--neon)]/10 px-3 py-2 text-sm text-red-300">
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-lg border border-green-500/40 bg-green-500/10 px-3 py-2 text-sm text-green-300">
              <CheckCircle2 size={18} className="shrink-0" />
              <span>Acesso correto, redirecionando para o painel...</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || success}
            className="neon-btn w-full rounded-lg py-3 font-semibold text-white disabled:opacity-60"
          >
            {success ? 'Redirecionando...' : loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className="text-center text-xs text-[var(--muted)] mt-6">
          Seu acesso é criado pelo administrador do painel.
        </p>
      </div>
    </main>
  );
}
