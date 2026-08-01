# GERADOR DYABYNHO

- One-line positioning: Painel SaaS de geração de imagens por IA com créditos pagos, para vender acesso a clientes.
- Target users: Dono do painel (admin) que revende geração de imagens; clientes finais com login criado pelo admin.
- Core features:
  1. Login/senha (contas criadas manualmente pelo admin, sem auto-registro público).
  2. Gerador de imagem (prompt livre -> qualquer imagem), Editor de imagem (upload + instrução de edição), Banner de anúncio (template com título/subtítulo/CTA).
  3. Sistema de moedas/créditos: cada geração consome moedas; admin adiciona moedas manualmente ou via compra aprovada.
  4. Galeria pessoal com salvar/baixar imagens geradas.
- Important features (P1):
  1. Pacotes de compra de moedas via Mercado Pago Checkout Pro (100/R$22, 350/R$55, 500/R$90, 1000/R$250) + webhook credita moedas automaticamente.
  2. E-mail de confirmação de compra via Resend.
  3. Painel admin: listar clientes, criar cliente, ajustar moedas manualmente, ver compras.
- Device strategy: adaptive
- Design style: Preto com vermelho neon, estética "painel"/dashboard moderno e agressivo (glow neon, cards escuros).
- Technical constraints: Next.js App Router + Cloudflare Workers (sem Node nativo). Geração de imagem via ferramenta interna `image_gen` (sem API key externa). Mercado Pago Access Token e Resend API key configurados depois pelo usuário via env.
- Nova Agent: not needed
- Completed: brief criado.
- Current iteration: arquitetura de dados (users/moedas/gerações/pedidos), auth local admin/cliente, telas do painel, integração Mercado Pago + webhook + email.
