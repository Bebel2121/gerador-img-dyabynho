import { pgTable, text, integer, timestamp } from 'drizzle-orm/pg-core';
import { users } from './users';

// Sessões de login (cookie opaco -> sessão server-side).
export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(), // token opaco (armazenado no cookie)
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

// Histórico de crédito/débito de moedas (auditoria).
export const creditTransactions = pgTable('credit_transactions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(), // positivo = crédito, negativo = débito
  reason: text('reason').notNull(), // 'admin_grant' | 'purchase' | 'generation_spend' | 'admin_revoke'
  metadata: text('metadata'), // JSON string livre (ex: id do pedido, prompt, etc.)
  createdBy: text('created_by'), // id do admin que fez o ajuste manual (se aplicável)
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Imagens geradas pelos clientes (galeria).
export const generations = pgTable('generations', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tool: text('tool').notNull(), // 'generate' | 'edit' | 'banner'
  prompt: text('prompt').notNull(),
  imageUrl: text('image_url').notNull(),
  costCredits: integer('cost_credits').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Pedidos de compra de moedas via Mercado Pago.
export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  packageId: text('package_id').notNull(), // 'pack_100' | 'pack_350' | 'pack_500' | 'pack_1000'
  credits: integer('credits').notNull(),
  amountCents: integer('amount_cents').notNull(), // valor em centavos (BRL)
  status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected' | 'cancelled'
  mpPreferenceId: text('mp_preference_id'),
  mpPaymentId: text('mp_payment_id'),
  emailSent: integer('email_sent').notNull().default(0), // 0/1
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
