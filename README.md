# GERADOR DYABYNHO

Painel profissional de geração de imagens por IA, com sistema de login/senha (contas criadas pelo administrador), moedas/créditos, compra de pacotes via Mercado Pago e envio de e-mail de confirmação de compra.

---

## 🚀 Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Banco de dados**: PostgreSQL + Drizzle ORM
- **Geração de imagem**: BTY LLM Gateway (`gpt-image-2-gen` / `gpt-image-2-edit`)
- **Pagamentos**: Mercado Pago (Checkout Pro + Webhook)
- **E-mail**: Resend
- **Estilo**: Tailwind CSS v4 — tema preto com vermelho neon

---

## 📂 Estrutura

```text
src/
├── app/
│   ├── login/            # Tela de login
│   ├── painel/           # Área do cliente (gerar, editar, banner, galeria, moedas)
│   ├── admin/            # Área do administrador (clientes, pedidos)
│   └── api/              # Rotas de backend (auth, generate, edit, banner, payments...)
├── components/panel/     # Componentes de UI do painel (Shell, ResultCard...)
├── server/               # Lógica de servidor (sessão, créditos, gateway de imagem, Mercado Pago, e-mail)
└── db/schemas/           # Schemas Drizzle (users, sessions, generations, orders...)
```

---

## 🔑 Contas e créditos

- O administrador cria os logins dos clientes dentro do painel (`/admin`).
- Não existe cadastro público — apenas o admin cria e gerencia contas.
- Cada geração de imagem custa **10 moedas** (configurável em `src/server/credits.ts`).
- O admin pode adicionar ou remover moedas manualmente a qualquer momento.

### Pacotes de moedas

| Pacote | Preço |
| --- | --- |
| 100 moedas | R$ 22,00 |
| 350 moedas | R$ 55,00 |
| 500 moedas | R$ 90,00 |
| 1000 moedas | R$ 250,00 |

---

## ⚙️ Configuração necessária

No arquivo `.env`:

- `MERCADOPAGO_ACCESS_TOKEN` — Access Token de produção da sua conta Mercado Pago.
- `RESEND_API_KEY` e `RESEND_FROM_EMAIL` — para o e-mail de confirmação de compra.
- `ADMIN_USER` / `ADMIN_PASS` — usados apenas pelo script `scripts/seed-admin.mjs` na primeira criação do admin.

## 🎮 Quick Start

```bash
pnpm install
pnpm db:migrate       # aplica as migrações no banco
node scripts/seed-admin.mjs   # cria a conta admin inicial (se ainda não existir)
pnpm dev
```

Acesse `http://localhost:13000/login`.

---

Developed with ❤️ for Advanced Agentic Coding.
