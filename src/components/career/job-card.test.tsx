import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CareerMeta, JobCard as Card } from '@/lib/career/types';
import { JobCard } from './job-card';

const meta = { contractTypes: {}, professions: {}, experienceLevels: {}, schedules: {} } as unknown as CareerMeta;
const job = (verified: boolean): Card => ({ id: 'j1', slug: 'offre', transaction: 'cdi', category: 'assistant', title: 'Assistante dentaire', city: 'Rabat', district: null, price: null, priceUnit: null, featured: false, verified, publisher: 'Cabinet fictif', publishedAt: null });

describe('Offres d’emploi : même badge de confiance que les annonces (A05-10)', () => {
  it('structure vérifiée : badge « Annonceur vérifié » avec son explication ; sinon rien', () => {
    const html = renderToStaticMarkup(<JobCard job={job(true)} meta={meta} />);
    expect(html).toContain('data-statut-confiance="annonceur"');
    expect(html).toContain('Annonceur vérifié (L’équipe Wisal a examiné');
    expect(renderToStaticMarkup(<JobCard job={job(false)} meta={meta} />)).not.toContain('vérifié');
  });

  it('aucun écran ne dessine son propre badge « vérifié »', () => {
    const src = path.resolve(__dirname, '../..');
    const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
      const p = path.join(dir, f);
      return statSync(p).isDirectory() ? files(p) : /\.tsx$/.test(f) && !/\.test\.tsx$/.test(f) ? [p] : [];
    });
    const faulty = files(src).filter((f) => /\bverified\s*&&\s*\(?\s*<(?!StatutConfiance)/.test(readFileSync(f, 'utf8')));
    expect(faulty.map((f) => path.relative(src, f))).toEqual([]);
  });
});
