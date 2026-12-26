import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACCOUNT_TYPES, landingFor } from '@/lib/auth';
import { quickActionsFor } from '@/lib/account-actions';

const SRC = path.resolve(__dirname, '../..');
const read = (p: string) => readFileSync(path.join(SRC, p), 'utf8');

describe('QUALITE-FINALE (site)', () => {
  it('parcours-20 : aucune carte de résultats n’affiche une image sans repli (photo supprimée entre-temps)', () => {
    const cards = ['components/immo/listing-card.tsx', 'components/transfer/transfer-card.tsx', 'components/equip/product-card.tsx', 'components/supply/product-card.tsx', 'components/lab/lab-card.tsx', 'components/designbuild/pro-card.tsx'];
    for (const f of cards) {
      const src = read(f);
      const safe = src.includes('<CardImage') || /<(Variant)?Image[^>]*onError=/.test(src);
      expect(safe, f).toBe(true);
      // toute balise <Image> ou <VariantImage> (variantes de largeur, 22/12/2026) restante doit gérer l'erreur
      for (const m of src.matchAll(/<(Variant)?Image\b[^>]*>/g)) expect(m[0], f).toContain('onError');
    }
    expect(read('components/ui/card-image.tsx')).toContain('onError={() => setBroken(true)}');
  });

  it('parcours-24 : type « Architecte / entreprise de travaux » proposé et dirigé vers le profil professionnel', () => {
    const t = ACCOUNT_TYPES.find((x) => x.value === 'designbuild_pro');
    expect(t?.label).toBe('Architecte / entreprise de travaux');
    expect(t?.org).toBeUndefined(); // la structure (conception ou travaux) se crée dans le profil pro
    expect(landingFor('designbuild_pro')).toBe('/espace/pro');
    expect(landingFor('candidate')).toBe('/espace/career/profil');
    expect(landingFor('practitioner')).toBe('/espace');
    // Sans cabinet, ou repreneur : le projet d'abord (27/12/2026)
    expect(landingFor('practitioner', false)).toBe('/mon-projet');
    expect(landingFor('buyer')).toBe('/mon-projet');
    expect(landingFor('owner')).toBe('/immo/publier');
    expect(quickActionsFor('designbuild_pro')[0]!.href).toBe('/espace/pro');
  });

  it('parcours-17 : la demande de financement intègre l’inscription (code e-mail sur place, retour à la demande)', () => {
    const src = read('components/finance/request-flow.tsx');
    expect(src).toContain('<RegisterFlow suite={here} />');
    expect(src).not.toContain('/inscription?suite=');
    expect(read('components/auth/register-flow.tsx')).toContain('safeNext(suite ?? sp.get(\'suite\'), landingFor(type, hasOrg))');
  });

  it('parcours-18 : la bibliothèque de carte attend que la carte approche de l’écran', () => {
    const src = read('components/maps/use-map-adapter.ts');
    expect(src).toContain('IntersectionObserver');
    expect(src).toMatch(/if \(!cfg \|\| !el \|\| !visible\) return;/);
  });

  it('le badge « Exemple » est dans la ligne d’étiquettes des cartes (pas une ligne à part)', () => {
    const files: string[] = [];
    const walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(path.join(d, e.name)) : /card\.tsx$/.test(e.name) && files.push(path.join(d, e.name)); };
    walk(path.join(SRC, 'components'));
    const offenders = files.filter((f) => /<ExampleBadge[^>]*className="self-start"/.test(readFileSync(f, 'utf8')) && !f.includes('event-card') && !f.includes('pro-card'));
    expect(offenders).toEqual([]);
  });
});
