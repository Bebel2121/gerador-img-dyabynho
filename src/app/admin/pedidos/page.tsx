'use client';

import { useEffect, useState } from 'react';

type Order = {
  id: string;
  packageId: string;
  credits: number;
  amountCents: number;
  status: string;
  createdAt: string;
  username: string;
  displayName: string;
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  rejected: 'Rejeitado',
  cancelled: 'Cancelado',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'text-yellow-400',
  approved: 'text-green-400',
  rejected: 'text-red-400',
  cancelled: 'text-[var(--muted)]',
};

export default function AdminPedidosPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/orders')
      .then((r) => r.json())
      .then((json) => setOrders(json.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Pedidos</h2>
        <p className="text-[var(--muted)] text-sm mt-1">Compras de moedas realizadas pelos clientes via Mercado Pago.</p>
      </div>

      {loading && <p className="text-[var(--muted)]">Carregando...</p>}

      {!loading && orders.length === 0 && (
        <div className="neon-card p-10 text-center text-[var(--muted)]">Nenhum pedido registrado ainda.</div>
      )}

      {!loading && orders.length > 0 && (
        <div className="neon-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-[var(--muted)]">
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Moedas</th>
                <th className="px-4 py-3">Valor</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Data</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-[var(--border)]/60">
                  <td className="px-4 py-3">
                    <p className="font-medium">{order.displayName}</p>
                    <p className="text-xs text-[var(--muted)]">{order.username}</p>
                  </td>
                  <td className="px-4 py-3" translate="no">{order.credits}</td>
                  <td className="px-4 py-3" translate="no">
                    {(order.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </td>
                  <td className={`px-4 py-3 font-medium ${STATUS_COLORS[order.status] || ''}`}>
                    {STATUS_LABELS[order.status] || order.status}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)] text-xs">
                    {new Date(order.createdAt).toLocaleString('pt-BR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
