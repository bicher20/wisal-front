import { describe, expect, it } from 'vitest';
import { APPLY_ANCHOR_ATTR, APPLY_ANCHOR_SCRIPT, restoreApplyAnchor } from '../career/apply-anchor';

function fakeEnv(url: string) {
  const u = new URL(url);
  const attrs = new Map<string, string>();
  const calls: string[] = [];
  const location = { get hash() { return u.hash; }, get pathname() { return u.pathname; }, get search() { return u.search; } };
  const history = { state: { k: 1 }, replaceState: (_s: unknown, _t: string, next: string) => { const n = new URL(next, u); u.hash = n.hash; calls.push(next); } };
  const documentElement = { setAttribute: (k: string, v: string) => attrs.set(k, v), getAttribute: (k: string) => attrs.get(k) ?? null, removeAttribute: (k: string) => attrs.delete(k) };
  let scrolled = 0;
  const document = { documentElement, getElementById: (id: string) => (id === 'postuler' ? { scrollIntoView: () => (scrolled += 1) } : null) };
  return { u, attrs, calls, location, history, document, scrolled: () => scrolled };
}

describe('ancre #postuler différée (#45)', () => {
  it('le script du bloc d’attente retire l’ancre et la mémorise ; le panneau la remet et fait défiler une fois', () => {
    const e = fakeEnv('http://site.test/career/assistante?utm=x#postuler');
    new Function('location', 'history', 'document', APPLY_ANCHOR_SCRIPT)(e.location, e.history, e.document);
    expect(e.u.hash).toBe('');
    expect(e.calls).toEqual(['/career/assistante?utm=x']);
    expect(e.attrs.get(APPLY_ANCHOR_ATTR)).toBe('postuler');
    const win = { location: e.location, history: e.history } as unknown as Window;
    expect(restoreApplyAnchor(e.document as unknown as Document, win)).toBe(true);
    expect(e.u.hash).toBe('#postuler');
    expect(e.scrolled()).toBe(1);
    expect(restoreApplyAnchor(e.document as unknown as Document, win)).toBe(false);
    expect(e.scrolled()).toBe(1);
  });
  it('sans ancre #postuler : rien ne change', () => {
    const e = fakeEnv('http://site.test/career/assistante#description');
    new Function('location', 'history', 'document', APPLY_ANCHOR_SCRIPT)(e.location, e.history, e.document);
    expect(e.u.hash).toBe('#description');
    expect(restoreApplyAnchor(e.document as unknown as Document, { location: e.location, history: e.history } as unknown as Window)).toBe(false);
  });
});
