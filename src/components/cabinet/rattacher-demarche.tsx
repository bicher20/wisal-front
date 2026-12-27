'use client';

import { Button, Modal } from '@heroui/react';
import { Check, LinkSimple } from '@phosphor-icons/react/dist/ssr';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { LoadFailure } from '@/components/load-failure';
import { leadRubricLabel } from '@/lib/account';
import { useGeste, type Geste } from '@/lib/cabinet/api';
import { clientFetch } from '@/lib/api';
import { DEMANDE_SANS_TITRE } from '@/lib/cabinet/textes';
import type { ProjectLead, RefKind } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate } from '@/lib/format';

/** `sentAsGuest` : envoyée sans connexion avec l'adresse du compte ; la personne dit elle-même si c'est bien elle. */
type Demande = Pick<ProjectLead, 'id' | 'reference' | 'rubric' | 'title' | 'createdAt'> & { sentAsGuest?: boolean };
type Element = { kind: RefKind; refId: string; title: string | null; subtitle: string | null };
type Candidats = { leads: Demande[]; listings: Element[]; orders: Element[]; offers: Element[] };
type Ligne = { id: string; nom: string; detail: string; geste: Geste };

export function RattacherDemarche({ projet }: { projet: string }) {
  const { t: tf } = useDictionary();
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <Button variant="outline" onPress={() => setOuvert(true)} className="h-auto min-h-11 whitespace-normal bg-card py-2">
        <LinkSimple size={18} aria-hidden className="shrink-0" /> {tf('projet.rattacher.ouvrir', 'Rattacher une démarche existante')}
      </Button>
      <Modal>
        <Modal.Backdrop isOpen={ouvert} onOpenChange={setOuvert}>
          <Modal.Container>
            <Modal.Dialog className="sm:max-w-[560px]">
              <Modal.Header><Modal.Heading>{tf('projet.rattacher.titre', 'Rattacher une démarche existante')}</Modal.Heading></Modal.Header>
              <Modal.Body>{ouvert && <Choix projet={projet} />}</Modal.Body>
              <Modal.Footer><Button variant="secondary" onPress={() => setOuvert(false)}>{tf('projet.rattacher.fermer', 'Terminer')}</Button></Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}

function Choix({ projet }: { projet: string }) {
  const { t: tf, tm } = useDictionary();
  const q = useQuery({ queryKey: ['cabinet-project-candidates', projet], staleTime: 0, queryFn: () => clientFetch<Candidats>(`/api/cabinet-projects/${projet}/candidates`) });
  const geste = useGeste(projet);
  // Rattachée : la ligne reste, cochée ; la retirer sous le doigt ferait toucher la suivante
  const [faits, setFaits] = useState<string[]>([]);
  if (q.isPending) return <div className="h-40 animate-pulse rounded-2xl bg-page" aria-busy />;
  if (!q.data) return <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{tf('projet.rattacher.erreur', 'Vos démarches n’ont pas pu être chargées.')}</LoadFailure>;
  const elements = (l: Element[], defaut: string): Ligne[] => l.map((e) => ({ id: e.refId, nom: e.title ?? defaut, detail: e.subtitle ?? '', geste: { path: '/items', body: { kind: e.kind, refId: e.refId } } }));
  const groupes: [string, Ligne[]][] = [
    [
      tf('projet.rattacher.demandes', 'Vos demandes'),
      q.data.leads.map((l) => ({
        id: l.id,
        nom: l.title || tm(DEMANDE_SANS_TITRE, { reference: l.reference }),
        detail: [leadRubricLabel(l), l.reference, formatDate(l.createdAt), l.sentAsGuest && tf('projet.rattacher.sans_connexion', 'envoyée sans connexion, avec votre adresse')].filter(Boolean).join(' · '),
        geste: { path: `/leads/${l.id}`, method: 'PUT' },
      })),
    ],
    [tf('projet.rattacher.annonces', 'Vos annonces favorites'), elements(q.data.listings, tf('projet.rattacher.annonce', 'Annonce'))],
    [tf('projet.rattacher.commandes', 'Vos commandes'), elements(q.data.orders, tf('projet.rattacher.commande', 'Commande'))],
    [tf('projet.rattacher.offres', 'Vos offres d’emploi'), elements(q.data.offers, tf('projet.rattacher.offre', 'Offre d’emploi'))],
  ];
  const remplis = groupes.filter(([, l]) => l.length);
  if (!remplis.length) return <p className="text-sm text-subtle">{tf('projet.rattacher.vide', 'Rien à rattacher pour l’instant. Vos demandes, favoris, commandes et offres d’emploi hors projet apparaîtront ici.')}</p>;
  return (
    <div className="flex flex-col gap-5">
      {remplis.map(([titre, liste]) => (
        <section key={titre}>
          <h3 className="text-sm font-semibold text-brand-ink">{titre}</h3>
          <ul className="mt-1 divide-y divide-line">
            {liste.map(({ id, nom, detail, geste: g }) => {
              const fait = faits.includes(id);
              return (
                <li key={id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="font-medium text-ink [overflow-wrap:anywhere]">{nom}</p>
                    {detail && <p className="text-sm text-subtle">{detail}</p>}
                  </div>
                  <button
                    type="button"
                    aria-disabled={fait || geste.isPending}
                    aria-label={fait ? tf('projet.rattacher.fait_nom', 'Rattaché : {nom}', { nom }) : tf('projet.rattacher.faire_nom', 'Rattacher : {nom}', { nom })}
                    onClick={() => { if (!fait && !geste.isPending) geste.mutate(g, { onSuccess: () => setFaits((l) => [...l, id]) }); }}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${fait ? 'text-ok' : 'border-[1.5px] border-line-strong text-brand-ink hover:bg-page'}`}
                  >
                    {fait && <Check size={16} weight="bold" aria-hidden />}
                    {fait ? tf('projet.rattacher.fait', 'Rattaché') : tf('projet.rattacher.faire', 'Rattacher')}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
