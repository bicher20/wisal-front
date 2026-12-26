import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Envoi XHR simulé : `replies` donne les réponses successives, `sent` les jetons CSRF présentés. */
let replies: { status: number; body: unknown; /** Ne répond jamais. */ fige?: boolean }[];
let sent: { url: string; csrf: string | undefined }[];
let calls: string[];
class FakeXhr {
  upload: { onprogress?: (e: { lengthComputable: boolean; loaded: number; total: number }) => void } = {};
  headers: Record<string, string> = {};
  url = '';
  status = 0;
  responseText = '';
  withCredentials = false;
  onload = () => {};
  onabort = () => {};
  onloadend = () => {};
  abort() {
    this.onabort();
    this.onloadend();
  }
  open(_m: string, url: string) {
    this.url = url;
  }
  setRequestHeader(k: string, v: string) {
    this.headers[k] = v;
  }
  send() {
    sent.push({ url: new URL(this.url).pathname, csrf: this.headers['X-CSRF-Token'] });
    const r = replies.shift()!;
    this.upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 2 });
    if (r.fige) return;
    this.status = r.status;
    this.responseText = JSON.stringify(r.body);
    queueMicrotask(() => {
      this.onload();
      this.onloadend();
    });
  }
}
const file = new File(['%PDF'], 'bilan.pdf');
const ok = { status: 201, body: { id: 'd1', filename: 'bilan.pdf' } };

beforeEach(() => {
  vi.resetModules();
  sent = [];
  calls = [];
  let n = 0;
  vi.stubGlobal('XMLHttpRequest', FakeXhr);
  vi.stubGlobal('fetch', async (u: string) => {
    calls.push(new URL(u).pathname);
    return new Response(JSON.stringify(u.endsWith('/csrf') ? { csrfToken: `c${++n}` } : { ok: true }), { status: 200 });
  });
});
afterEach(() => vi.unstubAllGlobals());

describe.each([
  ['financement', '/api/finance/requests/x/documents', async () => (await import('../../finance/upload')).uploadFinanceDocument],
  ['laboratoire', '/api/lab/orders/x/files', async () => (await import('../../lab/upload')).uploadLabFile],
])('envoi de pièce, %s (E6)', (_nom, path, load) => {
  it('jeton CSRF remplacé par un autre onglet : renvoyé une fois avec un jeton frais', async () => {
    replies = [{ status: 403, body: { code: 'CSRF_INVALID' } }, ok];
    const progress = vi.fn();
    expect(await (await load())('x', file, progress)).toEqual(ok.body);
    expect(sent).toEqual([{ url: path, csrf: 'c1' }, { url: path, csrf: 'c2' }]);
    expect(progress).toHaveBeenCalledWith(50);
  });

  it('session expirée : renouvelée, puis pièce renvoyée', async () => {
    replies = [{ status: 401, body: { code: 'TOKEN_EXPIRED' } }, ok];
    expect(await (await load())('x', file, () => {})).toEqual(ok.body);
    expect(calls.filter((c) => c === '/api/auth/refresh')).toHaveLength(1);
  });

  it('fichier refusé : message affichable, sans nouvel essai', async () => {
    replies = [{ status: 413, body: null }];
    await expect((await load())('x', file, () => {})).rejects.toMatchObject({ status: 413, message: expect.stringContaining('trop volumineux') });
    expect(sent).toHaveLength(1);
  });

  it('envoi figé, sans progrès ni réponse : abandonné après deux minutes, et dit', async () => {
    const envoyer = await load();
    vi.useFakeTimers();
    try {
      replies = [{ status: 0, body: null, fige: true }];
      const echec = vi.fn();
      envoyer('x', file, () => {}).catch(echec);
      await vi.advanceTimersByTimeAsync(119_000);
      expect(echec).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(2_000);
      expect(echec).toHaveBeenCalledWith(expect.objectContaining({ code: 'NETWORK', message: expect.stringContaining('Réessayez') }));
    } finally {
      vi.useRealTimers();
    }
  });
});
