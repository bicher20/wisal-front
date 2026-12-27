'use client';

import { Button, Drawer } from '@heroui/react';
import { Funnel, SlidersHorizontal } from '@phosphor-icons/react/dist/ssr';
import type { ReactNode } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';

export type TextesFiltres = { filtres: string; fermer: string; voir: string };

/**
 * Filtres d'une page de résultats (UX-014). Ordinateur : l'essentiel sur une seule ligne, le reste derrière « Plus de filtres », avec le
 * nombre de ceux qui y sont actifs. Téléphone et tablette : « Filtres » et le tri sur une ligne. Le panneau contient tous les filtres.
 */
export function BarreFiltres({ essentiels, tous, actifs, actifsCaches, tri, textes, pending }: { essentiels: ReactNode; tous: ReactNode; actifs: number; actifsCaches: number; tri: ReactNode; textes: TextesFiltres; pending: boolean }) {
  const { t: tf } = useDictionary();
  const panneau = (cote: 'bottom' | 'right') => (
    <Drawer.Backdrop>
      <Drawer.Content placement={cote}>
        <Drawer.Dialog className={cote === 'bottom' ? 'max-h-[90dvh]' : 'w-full max-w-md'}>
          <Drawer.CloseTrigger aria-label={textes.fermer} />
          <Drawer.Header>
            <Drawer.Heading>{textes.filtres}</Drawer.Heading>
          </Drawer.Header>
          <Drawer.Body className="overflow-y-auto">{tous}</Drawer.Body>
          <Drawer.Footer>
            <Button slot="close" isPending={pending} className="h-12 w-full bg-brand font-semibold text-white">
              {textes.voir}
            </Button>
          </Drawer.Footer>
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
  return (
    <>
      <div className="hidden items-end gap-3 lg:flex" data-filtres-essentiels>
        {essentiels}
        <Drawer>
          <Button variant="outline" className="h-12 shrink-0 bg-card font-semibold">
            <SlidersHorizontal size={18} aria-hidden /> {tf('filtre.plus', 'Plus de filtres')}
            {actifsCaches ? ` (${actifsCaches})` : ''}
          </Button>
          {panneau('right')}
        </Drawer>
      </div>
      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <Drawer>
          <Button variant="outline" className="h-full min-h-11 w-full bg-card font-semibold">
            <Funnel size={18} aria-hidden /> {textes.filtres}
            {actifs ? ` (${actifs})` : ''}
          </Button>
          {panneau('bottom')}
        </Drawer>
        {tri}
      </div>
    </>
  );
}
