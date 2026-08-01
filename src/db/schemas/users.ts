import { pgTable, text, integer, timestamp, boolean } from 'drizzle-orm/pg-core';

// Contas do painel: 1 admin (dono) + N clientes criados manualmente pelo admin.
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(), // login (normalizado, minúsculo)
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('client'), // 'admin' | 'client'
  displayName: text('display_name').notNull(),
  credits: integer('credits').notNull().default(0),
  active: boolean('active').notNull().default(true),
  email: text('email'), // opcional, usado para enviar confirmação de compra
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
