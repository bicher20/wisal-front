import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { SiteInfo } from '../types';
import { floatingVisible, TASK_PATHS } from '../whatsapp';

const APP = path.resolve(__dirname, '../../../app');
const wa = { number: '212600000000', floating: true, include: ['/'], exclude: [], paymentButton: true, messages: { page: '', listing: '', order: '', payment: '' } } satisfies NonNullable<SiteInfo['whatsapp']>;

/** Toutes les pages du site : « /immo/annonce/[slug] » → « /immo/annonce/x ». */
const pages = (dir = APP): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pages(path.join(dir, e.name)) : e.name === 'page.tsx' ? [path.relative(APP, dir)] : []));
const url = (p: string) => `/${p.replace(/\[[^\]]+\]/g, 'x')}`;

/** Pages à lire ou à parcourir : le bouton y est admis, et s'efface devant toute commande (use-free-spot). */
const LECTURE = [
  '/', '/academy', '/academy/x', '/academy/theme/x', '/ar/x', '/badges-de-confiance', '/build', '/build/pro/x', '/campus', '/campus/evenements/x', '/candidats', '/career', '/career/x', '/career/metier/x', '/career/ville/x',
  '/cgv', '/conditions', '/confidentialite', '/cookies', '/design', '/design/pro/x', '/equip', '/equip/x', '/equip/categorie/x', '/equip/occasion', '/immo', '/immo/annonce/x', '/immo/type/x', '/immo/ville/x',
  '/introuvable/annonce', '/introuvable/annonce-terminee', '/lab', '/lab/x', '/media', '/media/x', '/media/categorie/x', '/media/guides', '/media/guides/x', '/mentions-legales', '/qui-sommes-nous', '/supply', '/supply/x',
  '/tags/x', '/tarifs', '/transfer', '/transfer/annonce/x', '/transfer/ville/x', '/villes',
];

describe('bouton WhatsApp flottant : pages', () => {
  it('chaque page du site est classée : lecture (bouton admis) ou parcours (jamais de bouton)', () => {
    const visibles = pages().map(url).filter((p) => floatingVisible(wa, p)).sort();
    // Une page nouvelle apparaît ici : l'ajouter à LECTURE, ou à TASK_PATHS si l'on y remplit, choisit ou paie
    expect(visibles).toEqual([...LECTURE].sort());
  });

  it('aucun formulaire de page entière parmi les pages de lecture', () => {
    const parcours = /<(PublishWizard|SellForm|ValuationForm|RequestFlow|Simulator|ProjectForm|RequestPage|Checkout|CreationProjet|LoginFlow|RegisterFlow|ForgotFlow|CompareView)\b/;
    const fautes = pages().filter((p) => floatingVisible(wa, url(p)) && parcours.test(readFileSync(path.join(APP, p, 'page.tsx'), 'utf8')));
    expect(fautes).toEqual([]);
  });

  it('un réglage de l’admin ne remet pas le bouton dans un parcours, mais peut l’enlever ailleurs', () => {
    for (const p of TASK_PATHS) {
      expect(floatingVisible({ ...wa, include: [p] }, p), p).toBe(false);
      expect(floatingVisible({ ...wa, include: [p] }, `${p}/suite`), p).toBe(false);
    }
    expect(floatingVisible({ ...wa, exclude: ['/immo'] }, '/immo')).toBe(false);
    // Préfixe exact : /espace ne vaut pas /espaces-verts
    expect(floatingVisible(wa, '/espaces-verts')).toBe(true);
  });
});
