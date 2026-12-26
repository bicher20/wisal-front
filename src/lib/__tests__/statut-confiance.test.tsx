// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { StatutConfiance, STATUTS_ORDRE } from '@/components/ui/statut-confiance';

it('texte lu retenu dans chaque badge : il ne sort pas des listes défilantes et n’élargit pas la page', () => {
  const { container } = render(<>{STATUTS_ORDRE.flatMap((s) => [<StatutConfiance key={s} statut={s} />, <StatutConfiance key={`${s}-i`} statut={s} affichage="icone" />])}</>);
  const lus = [...container.querySelectorAll('.sr-only')];
  expect(lus).toHaveLength(STATUTS_ORDRE.length * 2);
  for (const e of lus) expect(e.parentElement!.classList).toContain('relative');
});
