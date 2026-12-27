'use client';

import { Button, Modal, toast } from '@heroui/react';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { StatutConfiance } from '@/components/ui/statut-confiance';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';
import { mad } from '@/lib/designbuild/format';
import type { MyProject, ProjectQuote } from '@/lib/designbuild/types';
import { formatDate } from '@/lib/format';
import { DocButton, type useOpenDocument } from './shared';

type Choice = Pick<MyProject, 'status' | 'quotes'>;

/**
 * Propositions reçues, ligne à ligne : montant, délai, validité, message, PDF. Sur ordinateur les lignes sont alignées d'une
 * proposition à l'autre (sous-grille) ; au téléphone, chacune garde les mêmes lignes dans le même ordre. Une donnée absente est
 * dite « non précisé », jamais devinée. Retenir une proposition ne transmet pas les coordonnées : l'accord est à part.
 */
export function DevisCompares({ project: p, open, openDoc, onChosen }: { project: MyProject; open: boolean; openDoc: ReturnType<typeof useOpenDocument>; onChosen: (next: Choice) => void }) {
  const { t: tf } = useDictionary();
  const none = <span className="font-normal text-subtle-2">{tf('espace.projets.non_precise', 'Non précisé')}</span>;
  const cols = p.quotes.length === 1 ? '' : p.quotes.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3';
  return (
    <>
      {p.quotes.length > 1 && <p className="text-subtle">{tf('espace.projets.comparer_aide', '{n} propositions, les mêmes lignes pour chacune.', { n: p.quotes.length })}</p>}
      <ul className={`grid gap-4 ${cols}`}>
        {p.quotes.map((q) => (
          <li key={q.forwardId} data-retenue={q.chosen || undefined} className={`grid content-start rounded-[var(--radius)] bg-card p-5 shadow-card md:row-span-7 md:grid-rows-subgrid md:gap-y-0 ${q.chosen ? 'outline-2 outline-brand' : ''}`}>
            <div className="flex flex-col items-start gap-1.5 pb-4">
              {q.chosen && <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand"><CheckCircle size={16} weight="fill" aria-hidden /> {tf('espace.projets.proposition_retenue', 'Proposition retenue')}</span>}
              <h3 className="font-display text-lg font-semibold leading-snug text-brand-ink"><Link href={`/${p.rubric}/pro/${q.profileSlug}`} className="hover:underline">{q.proName}</Link></h3>
              <StatutConfiance statut={q.verified && 'professionnel'} />
            </div>
            <Ligne label={tf('espace.projets.ligne_montant', 'Montant')}>{q.amountMad !== null ? <span className="font-display text-xl font-bold">{mad(q.amountMad)}</span> : none}</Ligne>
            <Ligne label={tf('espace.projets.ligne_delai', 'Délai')}>{q.delayWeeks ? (q.delayWeeks > 1 ? tf('espace.projets.semaines_n', '{n} semaines', { n: q.delayWeeks }) : tf('espace.projets.semaines_1', '{n} semaine', { n: q.delayWeeks })) : none}</Ligne>
            <Ligne label={tf('espace.projets.ligne_validite', 'Valable jusqu’au')}>{q.validUntil ? formatDate(q.validUntil) : none}</Ligne>
            <Ligne long label={tf('espace.projets.ligne_message', 'Message')}>{q.message ? <span className="whitespace-pre-line text-[0.9375rem] font-normal">{q.message}</span> : none}</Ligne>
            <Ligne label={tf('espace.projets.ligne_pdf', 'Devis PDF')}>{q.documentId ? <DocButton id={q.documentId} label={tf('espace.projets.ouvrir_le_devis_pdf', 'Ouvrir le devis PDF')} open={openDoc} /> : <span className="font-normal text-subtle-2">{tf('espace.projets.non_joint', 'Non joint')}</span>}</Ligne>
            <div className="border-t border-line pt-4 empty:hidden">
              {q.chosen ? <Suite project={p} quote={q} /> : open && q.chosen === false && <Retenir projectId={p.id} quote={q} change={p.quotes.some((x) => x.chosen)} consented={!!p.professionals?.find((x) => x.forwardId === q.forwardId)?.consentAt} onChosen={onChosen} />}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Au téléphone, libellé et valeur sur la même ligne (`long` : l'un sous l'autre, pour un texte). */
function Ligne({ label, long = false, children }: { label: string; long?: boolean; children: ReactNode }) {
  return (
    <dl className={`border-t border-line py-3 ${long ? '' : 'flex items-baseline justify-between gap-4 md:block'}`}>
      <dt className="shrink-0 text-sm text-subtle">{label}</dt>
      <dd className={`font-semibold text-ink md:mt-0.5 ${long ? 'mt-0.5' : 'text-right md:text-left'}`}>{children}</dd>
    </dl>
  );
}

/** Après le choix : dire si les coordonnées sont parties ou non, et où donner l'accord. */
function Suite({ project, quote }: { project: MyProject; quote: ProjectQuote }) {
  const { t: tf } = useDictionary();
  const pro = project.professionals?.find((x) => x.forwardId === quote.forwardId);
  if (pro?.consentAt) return <p className="text-sm text-subtle">{tf('espace.projets.retenue_accord_donne', '{nom} est prévenu et a vos coordonnées, avec votre accord.', { nom: quote.proName })}</p>;
  return (
    <p className="text-sm text-subtle">
      {tf('espace.projets.retenue_sans_accord', '{nom} est prévenu, sans vos coordonnées. Pour échanger directement, donnez votre accord.', { nom: quote.proName })}
      {pro?.consent && <a href="#accords" className="flex min-h-11 items-center font-semibold text-brand hover:underline">{tf('espace.projets.retenue_vers_accord', 'Donner mon accord')}</a>}
    </p>
  );
}

function Retenir({ projectId, quote, change, consented, onChosen }: { projectId: string; quote: ProjectQuote; change: boolean; consented: boolean; onChosen: (next: Choice) => void }) {
  const { t: tf } = useDictionary();
  const run = useMutation({
    mutationFn: () => clientFetch<Choice>(`/api/projects/mine/${projectId}/choose`, { body: { forwardId: quote.forwardId } }),
    onSuccess: (next) => {
      toast.success(tf('espace.projets.choix_enregistre', 'Votre choix est enregistré.'));
      onChosen(next);
    },
  });
  return (
    <Modal>
      <Button variant="outline" onPress={() => run.reset()} aria-label={tf('espace.projets.retenir_nom', 'Je retiens la proposition de {nom}', { nom: quote.proName })} className="min-h-11 w-full border-brand font-semibold text-brand">
        {tf('espace.projets.retenir', 'Je retiens cette proposition')}
      </Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[460px]">
            {({ close }) => (
              <>
                <Modal.Header>
                  <Modal.Heading>{tf('espace.projets.retenir_question', 'Retenir la proposition de {nom} ?', { nom: quote.proName })}</Modal.Heading>
                </Modal.Header>
                <Modal.Body className="flex flex-col gap-3 text-[0.9375rem] text-ink">
                  <p>{tf('espace.projets.retenir_texte', '{nom} et l’équipe Wisal sont prévenus de votre choix. Ce n’est pas une signature : vous pouvez encore changer d’avis.', { nom: quote.proName })}</p>
                  {change && <p>{tf('espace.projets.retenir_remplace', 'Ce choix remplace le précédent.')}</p>}
                  {!consented && <p className="font-semibold text-brand-ink">{tf('espace.projets.retenir_coordonnees', 'Vos coordonnées ne partent pas avec ce choix : il faut votre accord séparé.')}</p>}
                  {run.error && <p role="alert" className="text-sm text-danger">{errorMessage(run.error)}</p>}
                </Modal.Body>
                <Modal.Footer>
                  <Button variant="secondary" slot="close">{tf('espace.annonces.annuler', 'Annuler')}</Button>
                  <Button isPending={run.isPending} onPress={() => run.mutate(undefined, { onSuccess: close })} className="bg-brand font-semibold text-white">{tf('espace.projets.retenir_confirmer', 'Retenir')}</Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
