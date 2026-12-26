'use client';

import { Button, Modal } from '@heroui/react';
import { Archive, ArrowCounterClockwise, DotsThree, Flag, Pause, Trash } from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { usePopover } from '@/components/ui/use-popover';
import { useGeste, useSuppression } from '@/lib/cabinet/api';
import type { ProjectDetail, ProjectStatus } from '@/lib/cabinet/types';
import { errorMessage } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Pause, fin, archivage et suppression : rares, donc rangés dans un menu. */
export function MenuProjet({ project: p }: { project: ProjectDetail }) {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const menu = usePopover();
  const geste = useGeste(p.id);
  const supprimer = useSuppression(p.id);
  const [question, setQuestion] = useState(false);
  const suppression = useMutation({ mutationFn: supprimer, onSuccess: () => router.replace('/espace/projets') });
  const statut = (status: ProjectStatus) => {
    menu.close(true);
    geste.mutate({ path: '', method: 'PATCH', body: { status } });
  };
  const choix: [ProjectStatus, Icon, string][] = [
    ['active', ArrowCounterClockwise, tf('projet.menu_projet.reprendre', 'Reprendre le projet')],
    ['paused', Pause, tf('projet.menu_projet.pause', 'Mettre en pause')],
    ['completed', Flag, tf('projet.menu_projet.terminer', 'Marquer terminé')],
    ['archived', Archive, tf('projet.menu_projet.archiver', 'Archiver')],
  ];
  const ligne = 'flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[0.9375rem] font-medium hover:bg-page';
  return (
    <div className="relative shrink-0">
      <button type="button" {...menu.triggerProps} aria-label={tf('projet.menu_projet.titre', 'Options du projet')} className="flex size-11 items-center justify-center rounded-full text-brand-ink hover:bg-page">
        <DotsThree size={26} weight="bold" aria-hidden />
      </button>
      {menu.open && (
        <div {...menu.panelProps} className="absolute right-0 top-12 z-20 w-64 rounded-[1.25rem] bg-card p-2 shadow-raised">
          {choix.filter(([s]) => s !== p.status).map(([s, I, l]) => (
            <button key={s} type="button" disabled={geste.isPending} onClick={() => statut(s)} className={`${ligne} text-brand-ink`}><I size={18} aria-hidden /> {l}</button>
          ))}
          <button type="button" onClick={() => { menu.close(); suppression.reset(); setQuestion(true); }} className={`${ligne} text-danger`}><Trash size={18} aria-hidden /> {tf('projet.menu_projet.supprimer', 'Supprimer le projet')}</button>
        </div>
      )}
      <Modal>
        <Modal.Backdrop isOpen={question} onOpenChange={setQuestion}>
          <Modal.Container>
            <Modal.Dialog className="sm:max-w-[440px]">
              <Modal.Header><Modal.Heading>{tf('projet.suppression.titre', 'Supprimer ce projet ?')}</Modal.Heading></Modal.Header>
              <Modal.Body>
                <p className="text-sm text-subtle">{tf('projet.suppression.texte', 'Les notes, les dates et les éléments gardés sont effacés. Vos demandes, leurs réponses et leurs documents restent dans « Mes demandes ».')}</p>
                {suppression.error && <p role="alert" className="mt-3 text-sm text-danger">{errorMessage(suppression.error)}</p>}
              </Modal.Body>
              <Modal.Footer>
                <Button variant="secondary" onPress={() => setQuestion(false)}>{tf('projet.annuler', 'Annuler')}</Button>
                <Button isPending={suppression.isPending} onPress={() => suppression.mutate()} className="bg-danger text-white">{tf('projet.suppression.confirmer', 'Supprimer')}</Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  );
}
