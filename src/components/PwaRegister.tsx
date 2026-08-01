'use client';

import { useEffect } from 'react';

/**
 * Registra o Service Worker do PWA no navegador do cliente.
 * Silencioso e não-bloqueante: qualquer falha (browser sem suporte,
 * ambiente de preview sem HTTPS, etc.) apenas é logada e ignorada —
 * o painel funciona normalmente como site comum mesmo sem o PWA ativo.
 */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('Falha ao registrar o Service Worker do PWA:', err);
    });
  }, []);

  return null;
}
