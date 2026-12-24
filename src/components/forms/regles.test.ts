import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** Règles des formulaires faciles à oublier : lues dans le code, pour échouer dès qu'un nouveau formulaire les manque. */
const SRC = path.resolve(__dirname, '../..');
const files = (readdirSync(SRC, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).filter((f) => f.endsWith('.tsx') && !f.includes('.test.'));
const read = (f: string) => readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n');

describe('Règles des formulaires', () => {
  it('toute case d’accord passe par CaseAccord : elle n’est jamais recochée par le site (24/12/2026)', () => {
    const ACCORD = /accept|accord|consent|autoris|j’ai lu|conditions (générales|d’utilisation)/i;
    const faulty = files
      .filter((f) => f !== 'components/consents/case-accord.tsx')
      .flatMap((f) => [...read(f).matchAll(/<Checkbox[\s>][\s\S]*?<\/Checkbox>|<(?:Toggle|input)\b[^>]*checkbox[^>]*>|<Toggle\b[\s\S]*?<\/Toggle>/g)].filter((m) => ACCORD.test(m[0])).map((m) => `${f} : ${m[0].slice(0, 80)}`));
    expect(faulty).toEqual([]);
  });

  it('un formulaire dit pour qui, ou pour quoi, il est rempli ; « personne » se justifie ici (K1, K2)', () => {
    const NOBODY: Record<string, string> = {
      commande: 'un seul panier par compte',
      financement: 'demande à l’équipe Wisal ; la simulation est dans l’adresse, elle compte aussi',
      ceder: 'demande à l’équipe Wisal',
      'nouveau-message': 'message à l’équipe Wisal',
      'profil-candidat': 'un seul profil par compte',
      profil: 'le compte lui-même',
      credits: 'demande à l’équipe Wisal',
    };
    const uses = files.flatMap((f) => [...read(f).matchAll(/\bsaisie=(\{\{[^\n]*\}\}|"[^"]*"|\{[^\n]*\})/g)].map((m) => ({ f, text: m[1]! })));
    expect(uses.length).toBeGreaterThan(20);
    const unnamed = uses.filter(({ text }) => {
      const nom = /nom: '([\w-]+)'/.exec(text)?.[1];
      return !nom || !text.includes('pour:') || (/pour: (null|''|undefined)/.test(text) && !NOBODY[nom]);
    });
    expect(unnamed).toEqual([]);
    const names = uses.map(({ text }) => /nom: '([\w-]+)'/.exec(text)?.[1]);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });
});
