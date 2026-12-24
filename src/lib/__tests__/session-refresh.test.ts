import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * A05-1 : un seul renouvellement de session pour toute la page et tous les onglets.
 * Faux serveur avec la règle réelle de l'API (rotateSession) : un jeton de renouvellement présenté deux fois révoque
 * toute la session. Les onglets sont des copies séparées des modules du site, avec les mêmes cookies et le même stockage.
 */
type Refresh = 'normal' | 'refused' | 'down' | 'hang';

function createServer() {
  /** API à venir (E2) : sur une route ouverte à tous, jeton expiré → 401 TOKEN_EXPIRED, aucun jeton → visiteur. */
  const open = (access: string) => (access === 'expired' ? json(401, { code: 'TOKEN_EXPIRED', message: 'Session expirée.' }) : json(200, { as: access === 'valid' ? 'client' : 'visiteur' }));
  const jar = { access: 'expired', refresh: 'r1', csrf: '' };
  const server = { jar, refreshes: 0, reuse: false, clearsCookies: true, mode: 'normal' as Refresh, calls: [] as string[] };
  const used = new Set<string>();
  let n = 1;
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const handler = async (input: string | URL, init: RequestInit = {}): Promise<Response> => {
    const path = new URL(String(input)).pathname;
    const method = init.method ?? 'GET';
    server.calls.push(`${method} ${path}`);
    // Cookies envoyés au départ de la requête, comme dans un navigateur
    const sent = { ...jar };
    await wait(5);
    if (path === '/api/auth/csrf') {
      jar.csrf = `c${++n}`;
      return json(200, { csrfToken: jar.csrf });
    }
    if (method !== 'GET' && (init.headers as Record<string, string>)['X-CSRF-Token'] !== sent.csrf) return json(403, { code: 'CSRF_INVALID', message: 'Jeton invalide.' });
    if (path === '/api/auth/refresh') {
      server.refreshes++;
      if (server.mode === 'hang') return new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(init.signal!.reason)));
      if (server.mode === 'down') return json(503, { code: 'ERROR', message: 'Panne' });
      if (server.mode === 'refused' || used.has(sent.refresh) || server.reuse) {
        if (used.has(sent.refresh)) server.reuse = true;
        if (server.clearsCookies) jar.access = jar.refresh = '';
        return json(401, { code: 'UNAUTHORIZED', message: 'Session expirée. Reconnectez-vous.' });
      }
      used.add(sent.refresh);
      await wait(10);
      jar.refresh = `r${++n}`;
      jar.access = 'valid';
      return json(200, { ok: true });
    }
    if (path.startsWith('/api/ouverte')) return open(sent.access);
    if (sent.access !== 'valid' || server.reuse) return json(401, { code: 'TOKEN_EXPIRED', message: 'Session expirée.' });
    return json(200, { path });
  };
  return { ...server, server, handler };
}

function fakeStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

/** Verrou exclusif de navigator.locks, partagé par les onglets. */
function fakeLocks() {
  let tail: Promise<unknown> = Promise.resolve();
  return {
    request: <T,>(_name: string, _opts: object, cb: () => Promise<T>) => {
      const p = tail.then(cb);
      tail = p.catch(() => undefined);
      return p;
    },
  };
}

/** Un onglet : ses propres copies des modules (promesses et jeton CSRF en mémoire séparés). */
async function openTab() {
  vi.resetModules();
  const [api, supply, session] = await Promise.all([import('../api'), import('../supply/client'), import('../session-refresh')]);
  return { ...api, ...supply, ...session };
}

let s: ReturnType<typeof createServer>['server'];
beforeEach(() => {
  const { server, handler } = createServer();
  s = server;
  vi.stubGlobal('fetch', handler);
  vi.stubGlobal('localStorage', fakeStorage());
  vi.stubGlobal('navigator', { locks: fakeLocks() });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('renouvellement de session (A05-1)', () => {
  it('requêtes simultanées des deux clients : un seul renouvellement, toutes aboutissent', async () => {
    const tab = await openTab();
    const res = await Promise.all([
      tab.clientFetch<{ path: string }>('/api/messages'),
      tab.clientFetch<{ path: string }>('/api/chat/unread'),
      tab.supplyFetch<{ path: string }>('/api/supply/cart'),
      tab.supplyFetch<{ path: string }>('/api/supply/cart/items', { body: { qty: 1 } }),
    ]);
    expect(res.map((r) => r.path)).toEqual(['/api/messages', '/api/chat/unread', '/api/supply/cart', '/api/supply/cart/items']);
    expect(s.refreshes).toBe(1);
    expect(s.reuse).toBe(false);
  });

  it.each([
    ['avec navigator.locks', true],
    ['sans navigator.locks (repli localStorage)', false],
  ])('deux onglets en même temps : un seul renouvellement, %s', async (_label, locks) => {
    if (!locks) vi.stubGlobal('navigator', {});
    const a = await openTab();
    const b = await openTab();
    await Promise.all([a.clientFetch('/api/messages'), b.clientFetch('/api/messages'), b.supplyFetch('/api/supply/cart'), a.clientFetch('/api/favorites')]);
    expect(s.refreshes).toBe(1);
    expect(s.reuse).toBe(false);
  });

  it('une requête partie avant un renouvellement et refusée après ne renouvelle pas une seconde fois', async () => {
    const tab = await openTab();
    const before = Date.now() - 1;
    await tab.clientFetch('/api/messages');
    expect(await tab.renewSession(before)).toBe('ok');
    expect(s.refreshes).toBe(1);
  });

  it('jeton suivant expiré plus tard : nouveau renouvellement', async () => {
    const tab = await openTab();
    await tab.clientFetch('/api/messages');
    await new Promise((r) => setTimeout(r, 5));
    s.jar.access = 'expired';
    await tab.clientFetch('/api/messages');
    expect(s.refreshes).toBe(2);
    expect(s.reuse).toBe(false);
  });

  it('renouvellement refusé : 401 pour chaque requête et écran prévenu', async () => {
    s.mode = 'refused';
    const tab = await openTab();
    const end = vi.fn();
    const off = tab.onSessionEnded(end);
    const res = await Promise.allSettled([tab.clientFetch('/api/messages'), tab.clientFetch('/api/favorites')]);
    expect(res.map((r) => (r as PromiseRejectedResult).reason.status)).toEqual([401, 401]);
    expect(end).toHaveBeenCalledTimes(1);
    off();
  });

  it('API en panne pendant le renouvellement : erreur de connexion, pas une déconnexion', async () => {
    s.mode = 'down';
    const tab = await openTab();
    const end = vi.fn();
    tab.onSessionEnded(end);
    const e = await tab.clientFetch('/api/messages').catch((x: unknown) => x);
    expect(e).not.toBeInstanceOf(tab.ApiError);
    expect(tab.isApiUnavailable(e)).toBe(true);
    expect(end).not.toHaveBeenCalled();
    s.mode = 'normal';
    await expect(tab.clientFetch('/api/messages')).resolves.toBeTruthy();
  });

  it('renouvellement sans réponse : abandonné après le délai, le verrou est rendu aux autres onglets', async () => {
    // Délai du renouvellement raccourci (15 s → 40 ms)
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => timeout(ms === 15_000 ? 40 : ms));
    s.mode = 'hang';
    const a = await openTab();
    const b = await openTab();
    await expect(a.clientFetch('/api/messages')).rejects.toThrow('SESSION_RENEWAL_UNAVAILABLE');
    s.mode = 'normal';
    await expect(b.clientFetch('/api/messages')).resolves.toBeTruthy();
  });

  it('jeton CSRF remplacé par un autre onglet : l’écriture est renvoyée une fois avec un jeton frais', async () => {
    s.jar.access = 'valid';
    const a = await openTab();
    const b = await openTab();
    await a.clientFetch('/api/x', { body: {} });
    await b.clientFetch('/api/x', { body: {} });
    await expect(a.clientFetch('/api/x', { body: {} })).resolves.toEqual({ path: '/api/x' });
  });

  it('verrou gardé trop longtemps par un autre onglet : attente bornée, aucun renouvellement ni déconnexion', async () => {
    // Attente du verrou raccourcie (30 s → 40 ms) ; le verrou respecte le signal d'abandon, comme dans un navigateur
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => timeout(ms === 30_000 ? 40 : ms));
    const request = (_name: string, opts: { signal: AbortSignal }) => new Promise((_, reject) => opts.signal.addEventListener('abort', () => reject(opts.signal.reason)));
    vi.stubGlobal('navigator', { locks: { request } });
    const tab = await openTab();
    const end = vi.fn();
    tab.onSessionEnded(end);
    await expect(tab.clientFetch('/api/messages')).rejects.toThrow('SESSION_RENEWAL_UNAVAILABLE');
    expect(s.refreshes).toBe(0);
    expect(end).not.toHaveBeenCalled();
    // Verrou rendu : la session est toujours bonne
    vi.stubGlobal('navigator', { locks: fakeLocks() });
    await expect(tab.clientFetch('/api/messages')).resolves.toBeTruthy();
  });

  it('mauvais mot de passe : aucun renouvellement tenté', async () => {
    const tab = await openTab();
    await expect(tab.clientFetch('/api/auth/login', { body: {} })).rejects.toMatchObject({ status: 401 });
    expect(s.refreshes).toBe(0);
  });
});

describe('panne juste après un renouvellement réussi (M1, G1)', () => {
  /** L'API répond 401 TOKEN_EXPIRED quand sa base ne répond pas ; une session vraiment finie répond UNAUTHORIZED. */
  const after = (code: string) => {
    const real = globalThis.fetch;
    vi.stubGlobal('fetch', (input: string, init?: RequestInit) => (String(input).endsWith('/api/auth/me') ? Promise.resolve(new Response(JSON.stringify({ code, message: 'Session expirée.' }), { status: 401 })) : real(input, init)));
  };

  it('401 TOKEN_EXPIRED : panne passagère, la session n’est pas déclarée finie', async () => {
    after('TOKEN_EXPIRED');
    const tab = await openTab();
    const end = vi.fn();
    tab.onSessionEnded(end);
    const e = await tab.clientFetch('/api/auth/me').catch((x: unknown) => x);
    expect(s.refreshes).toBe(1);
    expect(end).not.toHaveBeenCalled();
    expect(tab.isApiUnavailable(e)).toBe(true);
  });

  it('401 UNAUTHORIZED : session révoquée, c’est bien la fin', async () => {
    after('UNAUTHORIZED');
    const tab = await openTab();
    const end = vi.fn();
    tab.onSessionEnded(end);
    await expect(tab.clientFetch('/api/auth/me')).rejects.toMatchObject({ status: 401 });
    expect(end).toHaveBeenCalledTimes(1);
  });
});

describe('jeton expiré sur une route ouverte à tous (E2)', () => {
  it.each(['lecture', 'écriture'])('client connecté : session renouvelée puis requête rejouée en client (%s)', async (kind) => {
    const tab = await openTab();
    const init = kind === 'écriture' ? { body: { qty: 1 } } : {};
    expect(await Promise.all([tab.supplyFetch('/api/ouverte/panier', init), tab.clientFetch('/api/ouverte/contact', init)])).toEqual([{ as: 'client' }, { as: 'client' }]);
    expect(s.refreshes).toBe(1);
  });

  it.each(['lecture', 'écriture'])('session vraiment finie : cookies effacés par l’API, la requête aboutit en visiteur (%s)', async (kind) => {
    s.mode = 'refused';
    const tab = await openTab();
    const end = vi.fn();
    tab.onSessionEnded(end);
    const init = kind === 'écriture' ? { body: { qty: 1 } } : {};
    expect(await tab.supplyFetch('/api/ouverte/panier', init)).toEqual({ as: 'visiteur' });
    expect(end).toHaveBeenCalledTimes(1);
    // Ensuite, visiteur ordinaire : plus aucun renouvellement
    expect(await tab.clientFetch('/api/ouverte/contact', init)).toEqual({ as: 'visiteur' });
    expect(s.refreshes).toBe(1);
  });

  it('API qui n’effacerait pas les cookies : une erreur, jamais de boucle', async () => {
    s.mode = 'refused';
    s.clearsCookies = false;
    const tab = await openTab();
    await expect(tab.clientFetch('/api/ouverte/panier')).rejects.toMatchObject({ status: 401 });
    expect(s.refreshes).toBe(1);
    expect(s.calls.filter((c) => c === 'GET /api/ouverte/panier')).toHaveLength(2);
  });
});
