import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, configure, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, vi } from 'vitest';
import { createQueryClient } from '../query-client';

/**
 * Outils communs des tests d'écran (*.test.tsx, navigateur simulé) : l'écran réel, un vrai client d'API, et seulement le
 * réseau remplacé. Un test décrit ce que la personne fait et vérifie la requête partie : il survit à une réécriture.
 */
export type Call = { method: string; path: string; body: unknown };
type Reply = { status?: number; body?: unknown };
type Route = Reply | ((call: Call) => Reply | Promise<Reply>);

/** Faux réseau : `routes` donne la réponse par « MÉTHODE /chemin » ; toute autre lecture répond 404. */
export function fakeApi(routes: Record<string, Route>) {
  const calls: Call[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const method = init.method ?? 'GET';
      const path = new URL(String(input)).pathname;
      const body = init.body instanceof FormData ? init.body : typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
      const call = { method, path, body };
      calls.push(call);
      const route = path === '/api/auth/csrf' ? { body: { csrfToken: 'jeton-de-test', idempotency: true } } : (routes[`${method} ${path}`] ?? { status: 404, body: { code: 'NOT_FOUND', message: 'Introuvable.' } });
      const { status = 200, body: out = null } = typeof route === 'function' ? await route(call) : route;
      return new Response(status === 204 ? null : JSON.stringify(out), { status, headers: { 'Content-Type': 'application/json' } });
    }),
  );
  return { calls, of: (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path) };
}

export const ME = { id: '11111111-1111-4111-8111-111111111111', email: 'dentiste@exemple.test', firstName: 'Test', lastName: 'Wisal', phone: '+212600000000', kind: 'client', accountType: 'practitioner', mfaEnabled: false };

export function renderScreen(ui: ReactElement) {
  const client = createQueryClient({ queries: { retry: false } });
  return { client, ...render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>) };
}

// Attente maximale d'un élément (1 s par défaut) : marge pour un poste chargé, aucun effet quand l'élément arrive
configure({ asyncUtilTimeout: 15_000 });

/** Fonctions du navigateur absentes de jsdom et utilisées par HeroUI. */
export function setupScreen() {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  window.matchMedia ??= ((query: string) => ({ matches: false, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false })) as typeof window.matchMedia;
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.getAnimations ??= () => [];
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});
