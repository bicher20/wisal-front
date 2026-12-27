import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** Règles des formulaires faciles à oublier : lues dans le code, pour échouer dès qu'un nouveau formulaire les manque. */
const SRC = path.resolve(__dirname, '../..');
const files = (readdirSync(SRC, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).filter((f) => f.endsWith('.tsx') && !f.includes('.test.'));
const read = (f: string) => readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n');

type Tag = { name: string; attrs: string; whole: string };
/** Balises ouvrantes de ces noms, attributs lus jusqu'au vrai « > » (accolades, flèches et textes compris), et leur contenu. */
function tags(code: string, names: string): Tag[] {
  const out: Tag[] = [];
  for (const m of code.matchAll(new RegExp(`<(${names})(?=[\\s/>])`, 'g'))) {
    let depth = 0;
    let i = m.index + m[0].length;
    for (; i < code.length; i++) {
      const c = code[i]!;
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '>' && !depth) break;
    }
    const closed = code[i - 1] === '/';
    const end = closed ? i + 1 : code.indexOf(`</${m[1]}>`, i);
    out.push({ name: m[1]!, attrs: code.slice(m.index + m[0].length, i), whole: code.slice(m.index, end) });
  }
  return out;
}

// ------------------------------------------------------------------ Pour qui, ou pour quoi

/** Formulaires qui ne s'adressent à personne en particulier. */
const NOBODY: Record<string, string> = {
  commande: 'un seul panier par compte',
  financement: 'demande à l’équipe Wisal ; la simulation est dans l’adresse, elle compte aussi',
  ceder: 'demande à l’équipe Wisal',
  estimation: 'calcul, rien n’est envoyé à quelqu’un',
  'nouveau-message': 'message à l’équipe Wisal',
  'profil-candidat': 'un seul profil par compte',
  profil: 'le compte lui-même',
  credits: 'demande à l’équipe Wisal',
  recrutement: 'demande à l’équipe Wisal',
};
/** Formulaires sans `saisie`, par fichier : combien, et pourquoi. */
const NOT_KEPT: Record<string, [number, string]> = {
  'app/espace/profil/page.tsx': [2, 'mot de passe, suppression du compte'],
  'components/auth/forgot-flow.tsx': [2, 'sans compte'],
  'components/auth/google-complete.tsx': [1, 'inscription'],
  'components/auth/login-flow.tsx': [1, 'connexion'],
  'components/auth/register-flow.tsx': [1, 'inscription'],
  'components/cabinet/creation-projet.tsx': [1, 'brouillon gardé dans l’onglet (lib/cabinet/brouillon.ts)'],
  'components/immo/contact-panel.tsx': [1, 'visiteur sans compte'],
  'components/supply/order-view.tsx': [1, 'recherche d’une commande sans compte'],
};

/** Ce qui ne va pas dans les formulaires d'un fichier. */
function formFaults(file: string, code: string): string[] {
  // `Form` écrit dans le fichier même (page serveur) : ce n'est pas celui du site
  if (/function Form\(/.test(code) || file === 'components/forms/form.tsx') return [];
  const forms = tags(code, 'Form');
  const faults: string[] = [];
  const without = forms.filter((t) => !/\bsaisie=/.test(t.attrs)).length;
  if (without !== (NOT_KEPT[file]?.[0] ?? 0)) faults.push(`${without} formulaire(s) sans saisie, ${NOT_KEPT[file]?.[0] ?? 0} attendu(s)`);
  for (const { attrs } of forms) {
    if (!/\bsaisie=/.test(attrs)) continue;
    const m = /\bsaisie=\{\{\s*nom:\s*'([\w-]+)',\s*pour:\s*([\s\S]*?),?\s*\}\}/.exec(attrs);
    if (!m) faults.push('saisie illisible : écrire saisie={{ nom: \'…\', pour: … }}');
    // null, undefined ou texte fixe : le même pour tous, donc aucun destinataire
    else if (/^(null|undefined|(['"`])[^$]*\2)$/.test(m[2]!.trim()) && !NOBODY[m[1]!]) faults.push(`${m[1]} : pour qui, ou pour quoi ?`);
  }
  return faults;
}

// ------------------------------------------------------------------ Cases qui ne sont pas des accords

/**
 * Toute case est un accord (`CaseAccord`, jamais recochée par le site), sauf celles-ci, reconnues à leur texte. Une case
 * nouvelle fait échouer le test : est-ce un accord ? Sinon, l'ajouter ici.
 */
const NOT_CONSENT: Record<string, string[]> = {
  'app/espace/cessions/[id]/page.tsx': ['espace.cessions.champ_prix_visible'],
  'app/espace/lab/page.tsx': ["status === 'all'"],
  'components/academy/course-form.tsx': ['key={v} value={v}'],
  'components/account/notification-preferences.tsx': ['aria-label', "'email'", "'inApp'"],
  'components/career/espace/form-bits.tsx': ['{children}'],
  'components/career/espace/job-form.tsx': ['espace.emploi.afficher_la_remuneration', 'espace.emploi.recrutement_urgent'],
  'components/career/espace/profile-editor.tsx': ['espace.emploi.je_suis_etudiant'],
  'components/consents/case-accord.tsx': ['{children}'],
  'components/designbuild/espace/pro-space.tsx': ['key={v} value={v}', 'key={c} value={c}'],
  'components/designbuild/project-form.tsx': ['key={v} value={v}', 'form.projet.le_cabinet_aura_une_salle'],
  'components/equip/compare-view.tsx': ['site.equipement.afficher_seulement_les_differences'],
  'components/equip/quote-form.tsx': ['site.equipement.je_souhaite_une_proposition_de'],
  'components/lab/profile-editor.tsx': ['espace.labo.j_accepte_les_empreintes', 'espace.labo.publier_ma_fiche'],
  'components/publish/fields.tsx': [],
  'components/publish/publish-wizard.tsx': ['draft.flags[k]'],
  'components/supply/catalog-filters.tsx': ['{label}', 'enStock', 'promo'],
  'components/transfer/valuation-form.tsx': ['form.cession.je_suis_proprietaire_des_murs'],
};
const boxFaults = (file: string, code: string) =>
  [...tags(code, 'Checkbox|Switch|Toggle'), ...tags(code, 'input').filter((t) => /type="checkbox"/.test(t.attrs))]
    .filter((t) => !(NOT_CONSENT[file] ?? []).some((known) => t.whole.includes(known)))
    .map((t) => `case à classer : ${t.whole.replace(/\s+/g, ' ').slice(0, 140)}`);

describe('Règles des formulaires', () => {
  it('chaque formulaire garde la saisie et dit pour qui, ou pour quoi, il est rempli (K1, K2, L1)', () => {
    expect(files.flatMap((f) => formFaults(f, read(f)).map((x) => `${f} : ${x}`))).toEqual([]);
    const names = files.flatMap((f) => [...read(f).matchAll(/saisie=\{\{\s*nom:\s*'([\w-]+)'/g)].map((m) => m[1]));
    expect(names.length).toBeGreaterThan(25);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });

  it('toute case qui n’est pas connue pour ne pas être un accord passe par CaseAccord (24/12/2026, L1)', () => {
    expect(files.flatMap((f) => boxFaults(f, read(f)).map((x) => `${f} : ${x}`))).toEqual([]);
  });

  it.each([
    ['pour: null sans raison', "<Form saisie={{ nom: 'essai', pour: null }}>"],
    ['pour: null sur plusieurs lignes', "<Form\n  onSubmit={(e) => { if (a > b) e.preventDefault(); }}\n  saisie={{\n    nom: 'essai',\n    pour: null,\n  }}\n>"],
    ['pour en texte fixe', "<Form saisie={{ nom: 'essai', pour: 'demande' }}>"],
    ['pour vide', "<Form saisie={{ nom: 'essai', pour: `` }}>"],
    ['sans saisie', '<Form className="x">'],
    ['saisie passée en variable', '<Form saisie={saisie}>'],
  ])('refuse un formulaire : %s', (_cas, code) => {
    expect(formFaults('components/essai.tsx', `${code}</Form>`)).toHaveLength(1);
  });
  it.each(["<Form saisie={{ nom: 'essai', pour: listingId }}>", "<Form\n saisie={{ nom: 'essai', pour: job?.id ?? 'nouvelle' }}>", "<Form saisie={{ nom: 'profil', pour: null }}>"])('accepte %s', (code) => {
    expect(formFaults('components/essai.tsx', `${code}</Form>`)).toEqual([]);
  });
  it.each([
    '<Switch isSelected={a} onChange={b}><Switch.Content>J’accepte</Switch.Content></Switch>',
    '<Checkbox isSelected={a}>Je veux recevoir les offres des partenaires</Checkbox>',
    '<Toggle isSelected={a} onChange={(v) => set(v)}>Partager mon profil</Toggle>',
    '<input type="checkbox" checked={a} />',
  ])('refuse une case inconnue : %s', (code) => {
    expect(boxFaults('components/essai.tsx', code)).toHaveLength(1);
  });
});
