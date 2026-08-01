'use client';

import { useEffect, useState } from 'react';
import { UserPlus, Coins, Ban, CheckCircle } from 'lucide-react';

type Client = {
  id: string;
  username: string;
  displayName: string;
  credits: number;
  active: boolean;
  email: string | null;
  createdAt: string;
};

export default function AdminClientesPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  async function loadClients() {
    setLoading(true);
    const res = await fetch('/api/admin/clients');
    const json = await res.json();
    setClients(json.items || []);
    setLoading(false);
  }

  useEffect(() => {
    loadClients();
  }, []);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Clientes</h2>
          <p className="text-[var(--muted)] text-sm mt-1">Crie contas e gerencie as moedas dos seus clientes.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="neon-btn flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white"
        >
          <UserPlus size={16} />
          Novo cliente
        </button>
      </div>

      {showCreate && (
        <CreateClientModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            loadClients();
          }}
        />
      )}

      {loading && <p className="text-[var(--muted)]">Carregando...</p>}

      {!loading && clients.length === 0 && (
        <div className="neon-card p-10 text-center text-[var(--muted)]">Nenhum cliente cadastrado ainda.</div>
      )}

      {!loading && clients.length > 0 && (
        <div className="neon-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-[var(--muted)]">
                <th className="px-4 py-3">Login</th>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Moedas</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <ClientRow key={client.id} client={client} onUpdated={loadClients} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ClientRow({ client, onUpdated }: { client: Client; onUpdated: () => void }) {
  const [adjusting, setAdjusting] = useState(false);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmingBlock, setConfirmingBlock] = useState(false);

  async function handleAdjust(sign: 1 | -1) {
    const value = parseInt(amount, 10);
    if (!value || value <= 0) return;

    setBusy(true);
    await fetch(`/api/admin/clients/${client.id}/credits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: value * sign }),
    });
    setBusy(false);
    setAdjusting(false);
    setAmount('');
    onUpdated();
  }

  async function handleToggleActive() {
    setBusy(true);
    await fetch(`/api/admin/clients/${client.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !client.active }),
    });
    setBusy(false);
    setConfirmingBlock(false);
    onUpdated();
  }

  return (
    <tr className="border-b border-[var(--border)]/60">
      <td className="px-4 py-3 font-medium">{client.username}</td>
      <td className="px-4 py-3 text-[var(--muted)]">{client.displayName}</td>
      <td className="px-4 py-3">
        <span className="inline-flex items-center gap-1 text-[var(--neon)] font-semibold" translate="no">
          <Coins size={14} />
          {client.credits}
        </span>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            client.active ? 'bg-green-500/10 text-green-400' : 'bg-[var(--neon)]/10 text-[var(--neon)]'
          }`}
        >
          {client.active ? <CheckCircle size={12} /> : <Ban size={12} />}
          {client.active ? 'Ativo' : 'Acesso bloqueado'}
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        {confirmingBlock ? (
          <div className="flex justify-end gap-2 items-center">
            <span className="text-xs text-[var(--muted)]">Bloquear o acesso de {client.username}?</span>
            <button
              onClick={handleToggleActive}
              disabled={busy}
              className="rounded-lg bg-[var(--neon)]/80 px-3 py-1.5 text-xs font-medium hover:bg-[var(--neon)]"
            >
              Sim, bloquear
            </button>
            <button onClick={() => setConfirmingBlock(false)} className="text-xs text-[var(--muted)]">
              Cancelar
            </button>
          </div>
        ) : !adjusting ? (
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setAdjusting(true)}
              className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs hover:border-[var(--neon)]"
            >
              Ajustar moedas
            </button>
            {client.active ? (
              <button
                onClick={() => setConfirmingBlock(true)}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--neon)]/50 text-[var(--neon)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--neon)]/10"
              >
                <Ban size={14} />
                Desativar acesso
              </button>
            ) : (
              <button
                onClick={handleToggleActive}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-lg border border-green-500/50 text-green-400 px-3 py-1.5 text-xs font-medium hover:bg-green-500/10"
              >
                <CheckCircle size={14} />
                Reativar acesso
              </button>
            )}
          </div>
        ) : (
          <div className="flex justify-end gap-2 items-center">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Qtd."
              className="w-20 rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] px-2 py-1.5 text-white text-xs outline-none focus:border-[var(--neon)]"
            />
            <button
              onClick={() => handleAdjust(1)}
              disabled={busy}
              className="rounded-lg bg-green-600/80 px-2 py-1.5 text-xs font-medium hover:bg-green-600"
            >
              + Add
            </button>
            <button
              onClick={() => handleAdjust(-1)}
              disabled={busy}
              className="rounded-lg bg-[var(--neon)]/80 px-2 py-1.5 text-xs font-medium hover:bg-[var(--neon)]"
            >
              - Rem
            </button>
            <button onClick={() => setAdjusting(false)} className="text-xs text-[var(--muted)]">
              Cancelar
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}

function CreateClientModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [initialCredits, setInitialCredits] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const res = await fetch('/api/admin/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username,
        password,
        displayName,
        email,
        initialCredits: parseInt(initialCredits, 10) || 0,
      }),
    });
    const json = await res.json();

    if (!res.ok) {
      setError(json.error === 'ACCOUNT_ALREADY_EXISTS' ? 'Esse login já existe.' : json.message || 'Erro ao criar cliente.');
      setSaving(false);
      return;
    }

    onCreated();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
      <div className="neon-card w-full max-w-md p-6">
        <h3 className="text-lg font-bold mb-4">Novo cliente</h3>
        <form onSubmit={handleSubmit} className="space-y-3">
          <ModalField label="Login" value={username} onChange={setUsername} required />
          <ModalField label="Senha" type="password" value={password} onChange={setPassword} required />
          <ModalField label="Nome de exibição" value={displayName} onChange={setDisplayName} />
          <ModalField label="E-mail (para receber confirmação de compra)" type="email" value={email} onChange={setEmail} />
          <ModalField label="Moedas iniciais" type="number" value={initialCredits} onChange={setInitialCredits} />

          {error && <p className="text-sm text-red-300">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-[var(--border)] py-2.5 text-sm font-medium text-[var(--muted)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 neon-btn rounded-lg py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Criando...' : 'Criar cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ModalField({
  label,
  value,
  onChange,
  type = 'text',
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wider text-[var(--muted)] mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] px-3 py-2 text-white text-sm outline-none focus:border-[var(--neon)]"
      />
    </div>
  );
}
