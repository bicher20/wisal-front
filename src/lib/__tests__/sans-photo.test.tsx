import { existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SansPhoto } from '@/components/ui/sans-photo';

it.each([['fauteuils', 'fauteuils'], ['radiologie-panoramique', 'radiologie'], ['famille-inconnue', 'autre'], [undefined, 'autre'], ['fourniture', 'fourniture']])('produit sans photo, famille %s : dessin « %s », fichier présent', (famille, dessin) => {
  expect(renderToStaticMarkup(<SansPhoto famille={famille} label="Photo à venir" />)).toContain(`data-dessin="${dessin}"`);
  expect(existsSync(`public/illustrations/materiel/${dessin}.svg`)).toBe(true);
});
