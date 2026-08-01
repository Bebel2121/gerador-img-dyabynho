// Seed: cria a conta admin inicial se ainda não existir.
// Uso: node scripts/seed-admin.mjs
// Lê DATABASE_URL do .env do projeto e ADMIN_USER/ADMIN_PASS (opcionais).

import postgres from 'postgres';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnv() {
  try {
    const content = readFileSync(path.join(__dirname, '..', '.env'), 'utf-8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      let value = trimmed.slice(idx + 1).trim();
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {
    // sem .env, segue com process.env já definido externamente
  }
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const iterations = 100000;
  const derivedBits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2$${iterations}$${toHex(salt.buffer)}$${toHex(derivedBits)}`;
}

function generateId(prefix) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
}

async function main() {
  loadEnv();
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL não definido');

  const adminUsername = (process.env.ADMIN_USER || 'admin').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASS || 'dyabynho2024';

  const sql = postgres(databaseUrl, { prepare: false, max: 1 });

  const existing = await sql`SELECT id FROM users WHERE username = ${adminUsername} LIMIT 1`;
  if (existing.length > 0) {
    console.log(`Admin "${adminUsername}" já existe. Nada a fazer.`);
    await sql.end();
    return;
  }

  const passwordHash = await hashPassword(adminPassword);
  const id = generateId('usr');

  await sql`
    INSERT INTO users (id, username, password_hash, role, display_name, credits, active, email, created_at, updated_at)
    VALUES (${id}, ${adminUsername}, ${passwordHash}, 'admin', 'Administrador', 0, true, NULL, now(), now())
  `;

  console.log(`Admin criado com sucesso: usuario="${adminUsername}" senha="${adminPassword}"`);
  console.log('IMPORTANTE: troque a senha depois de logar.');

  await sql.end();
}

main().catch((err) => {
  console.error('Erro ao criar admin:', err);
  process.exit(1);
});
