// Service Worker do GERADOR DYABYNHO — PWA instalável.
//
// Estratégia deliberadamente conservadora: cacheia apenas assets estáticos
// (ícones, manifest) para o app abrir rápido/offline-shell. NUNCA cacheia
// chamadas de API (/api/*) — login, geração de imagem, pagamento e galeria
// precisam sempre de dados atuais do servidor, cache aqui seria perigoso
// (ex: mostrar saldo de moedas desatualizado, ou sessão inválida).

const CACHE_VERSION = 'dyabynho-v1';
const STATIC_ASSETS = [
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Nunca intercepta API, autenticação ou navegação de páginas dinâmicas:
  // sempre busca a versão mais recente no servidor.
  if (
    request.method !== 'GET' ||
    url.pathname.startsWith('/api/') ||
    request.mode === 'navigate'
  ) {
    return;
  }

  // Apenas assets estáticos usam cache-first com atualização em segundo plano.
  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetchPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, response.clone()));
            }
            return response;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    );
  }
});
