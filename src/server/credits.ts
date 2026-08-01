import 'server-only';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { users, creditTransactions } from '@/db/schemas';
import { generateId } from './crypto';

export const GENERATION_COST = 10; // moedas por imagem gerada/editada/banner

export type CoinPackage = {
  id: string;
  credits: number;
  priceCents: number;
  label: string;
};

export const COIN_PACKAGES: CoinPackage[] = [
  { id: 'pack_100', credits: 100, priceCents: 2200, label: '100 moedas' },
  { id: 'pack_350', credits: 350, priceCents: 5500, label: '350 moedas' },
  { id: 'pack_500', credits: 500, priceCents: 9000, label: '500 moedas' },
  { id: 'pack_1000', credits: 1000, priceCents: 25000, label: '1000 moedas' },
];

export function getPackageById(id: string): CoinPackage | undefined {
  return COIN_PACKAGES.find((p) => p.id === id);
}

/** Débita moedas do usuário de forma atômica; lança erro se saldo insuficiente. */
export async function debitCredits(userId: string, amount: number, reason: string, metadata?: string): Promise<number> {
  const result = await db
    .update(users)
    .set({ credits: sql`${users.credits} - ${amount}`, updatedAt: new Date() })
    .where(sql`${users.id} = ${userId} AND ${users.credits} >= ${amount}`)
    .returning({ credits: users.credits });

  if (result.length === 0) {
    throw new Error('Saldo de moedas insuficiente.');
  }

  await db.insert(creditTransactions).values({
    id: generateId('ctx'),
    userId,
    amount: -amount,
    reason,
    metadata: metadata ?? null,
  });

  return result[0].credits;
}

/** Credita moedas ao usuário (compra aprovada ou ajuste manual do admin). */
export async function creditCredits(userId: string, amount: number, reason: string, createdBy?: string, metadata?: string): Promise<number> {
  const result = await db
    .update(users)
    .set({ credits: sql`${users.credits} + ${amount}`, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning({ credits: users.credits });

  if (result.length === 0) {
    throw new Error('Usuário não encontrado.');
  }

  await db.insert(creditTransactions).values({
    id: generateId('ctx'),
    userId,
    amount,
    reason,
    metadata: metadata ?? null,
    createdBy: createdBy ?? null,
  });

  return result[0].credits;
}
