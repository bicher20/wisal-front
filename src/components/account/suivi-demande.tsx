'use client';

import { CheckCircle, Circle, HourglassMedium, PhoneCall, ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useState } from 'react';
import { LEAD_STEPS as LEAD_STEPS_DEFAULT, type Journey, type LeadStep, type MyLeadDetail } from '@/lib/account';
import { useDictionary } from '@/lib/content/use-dictionary';
import { formatDate, formatDeadline } from '@/lib/format';

type Tools = ReturnType<typeof useDictionary>;
type Row = Journey['steps'][number];

/** Mots des étapes : ceux de l'API, sinon la table modifiable dans l'admin (Libellés et listes > Statuts). */
const words = (d: Tools, s: Pick<Row, 'key' | 'label' | 'description'>) => ({
  label: s.label ?? d.label('statut.demande', s.key, LEAD_STEPS_DEFAULT[s.key].label),
  hint: s.description ?? d.description('statut.demande', s.key, LEAD_STEPS_DEFAULT[s.key].hint),
});

const ICON = {
  done: <CheckCircle size={26} weight="fill" className="text-ok" aria-hidden />,
  waiting: <HourglassMedium size={26} weight="fill" className="text-warning" aria-hidden />,
  next: <Circle size={26} className="text-subtle-2" aria-hidden />,
};

/** Une étape : ce qui est fait et quand, ce qui est attendu, ou ce qui viendra. L'état est toujours écrit, l'icône ne fait que l'appuyer. */
function Etape({ row, title, state, current, last, children }: { row: Pick<Row, 'state'>; title: string; state: string; current: boolean; last: boolean; children?: React.ReactNode }) {
  return (
    <li className="relative flex gap-3 pb-6 last:pb-0" aria-current={current ? 'step' : undefined}>
      {!last && <span aria-hidden className="absolute bottom-0 left-[12px] top-7 w-0.5 bg-line" />}
      <span className="relative shrink-0 bg-card">{ICON[row.state]}</span>
      <div className="min-w-0">
        <p className={`text-base leading-[26px] ${row.state === 'next' ? 'text-subtle' : 'font-semibold text-ink'}`}>{title}</p>
        <p className={`text-sm ${row.state === 'waiting' ? 'font-semibold text-warning' : 'text-subtle'}`}>{state}</p>
        {children}
      </div>
    </li>
  );
}

/** Suite d'une demande : la même que celle lue par l'équipe, chaque étape faite étant un évènement enregistré. */
export function SuiviDemande({ journey: j }: { journey: Journey }) {
  const d = useDictionary();
  const { t: tf } = d;
  // Heure de l'affichage : rendu stable
  const [now] = useState(() => Date.now());
  const late = !!j.callbackBy && new Date(j.callbackBy).getTime() <= now;
  const names = (s: Row) => {
    if (!s.names.length) return null;
    const noms = s.names.join(', ');
    return s.key === 'answered' ? tf('suivi.de', 'De : {noms}', { noms }) : s.key === 'transferred' ? tf('suivi.a', 'À : {noms}', { noms }) : tf('suivi.pour', 'Pour : {noms}', { noms });
  };
  const state = (s: Row) =>
    s.state === 'waiting' ? tf('suivi.en_attente', 'En attente de votre réponse')
    : s.state === 'done' ? (s.at ? tf('suivi.fait_le', 'Le {date}', { date: formatDate(s.at) }) : '')
    : s.key === 'consent_requested' || s.key === 'transferred' ? tf('suivi.si_besoin', 'À venir, si un partenaire est utile')
    : tf('suivi.a_venir', 'À venir');
  return (
    <div data-testid="suivi-demande">
      {j.callbackBy && (
        <p className="mb-5 flex items-start gap-3 rounded-2xl bg-brand-soft px-4 py-3 text-base text-brand-ink">
          <PhoneCall size={22} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            {late
              ? tf('suivi.rappel_depasse', 'Vous deviez être rappelé avant le {date}. Vous attendez toujours ? Écrivez à l’équipe Wisal.', { date: formatDeadline(j.callbackBy) })
              : tf('suivi.rappel_avant', 'Un conseiller vous rappelle avant le {date}.', { date: formatDeadline(j.callbackBy) })}
            {late && <> <Link href="/espace/messages" className="inline-flex min-h-11 items-center font-semibold underline">{tf('suivi.ecrire', 'Écrire à l’équipe Wisal')}</Link></>}
          </span>
        </p>
      )}
      <ol>
        {j.steps.map((s, i) => {
          const w = words(d, s);
          // La fin d'une demande ouverte peut être l'une ou l'autre
          const end = s.key === 'closed' && s.state === 'next';
          return (
            <Etape key={s.key} row={s} title={end ? tf('suivi.fin', 'Clôturée ou annulée') : w.label} state={state(s)} current={s.key === j.step} last={i === j.steps.length - 1}>
              {names(s) && <p className="text-sm text-ink">{names(s)}</p>}
              {s.key === 'in_progress' && s.state === 'done' && j.presentedTo.length > 0 && <p className="text-sm text-ink">{tf('suivi.presentee', 'Projet présenté sans vos coordonnées à : {noms}', { noms: j.presentedTo.join(', ') })}</p>}
              {/* Offre notée par l'équipe, sans devis déposé ici : le dire, et où en demander le détail */}
              {s.key === 'answered' && s.state === 'done' && !s.names.length && (
                <p className="max-w-prose text-sm text-ink">
                  {tf('suivi.offre_equipe', 'L’équipe Wisal a noté une offre. Son détail n’est pas affiché ici.')}{' '}
                  <Link href="/espace/messages" className="inline-flex min-h-11 items-center font-semibold underline">{tf('suivi.ecrire', 'Écrire à l’équipe Wisal')}</Link>
                </p>
              )}
              {s.key === 'answered' && j.retained && <p className="text-sm text-ink">{tf('suivi.retenue', 'Vous avez retenu la proposition de {nom}.', { nom: j.retained })}</p>}
              {s.key === 'cancelled' && j.cancelledBy && <p className="text-sm text-ink">{j.cancelledBy === 'client' ? tf('suivi.annulee_client', 'Vous avez annulé cette demande.') : tf('suivi.annulee_equipe', 'L’équipe Wisal a arrêté cette demande.')}</p>}
              {s.state !== 'done' && <p className="mt-0.5 max-w-prose text-sm text-subtle">{end ? tf('suivi.fin_texte', 'La demande est close quand elle aboutit. Vous ne voulez plus continuer ? Dites-le à votre conseiller.') : w.hint}</p>}
            </Etape>
          );
        })}
      </ol>
      <Garantie />
    </div>
  );
}

export function Garantie() {
  const { t: tf } = useDictionary();
  return (
    <p className="mt-6 flex items-start gap-3 border-t border-line pt-4 text-sm text-subtle">
      <ShieldCheck size={22} className="shrink-0 text-ok" aria-hidden />
      {tf('suivi.garantie', 'Vos coordonnées, votre message et vos fichiers ne partent jamais sans votre accord, donné à chacun par son nom.')}
    </p>
  );
}

const SUITE: LeadStep[] = ['received', 'in_progress', 'consent_requested', 'transferred', 'answered'];
/** « Mes demandes » vide : ce qui se passe après un envoi, avec les mêmes étapes que celles d'une vraie demande. */
export function SuiteType() {
  const d = useDictionary();
  return (
    <div className="mt-8 border-t border-line pt-6 text-left">
      <ol className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {SUITE.map((key, i) => {
          const w = words(d, { key });
          return (
            <li key={key} className="flex gap-3">
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-ink">{i + 1}</span>
              <div>
                <p className="text-base font-semibold leading-8 text-ink">{w.label}</p>
                <p className="text-sm text-subtle">{w.hint}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <Garantie />
    </div>
  );
}

/** API d'avant la suite commune : seulement les dates qu'elle donne, rien n'est supposé. */
export function journeyOf(l: Pick<MyLeadDetail, 'journey' | 'status' | 'createdAt' | 'firstContactAt' | 'closedAt'>): Journey {
  if (l.journey) return l.journey;
  const steps: Journey['steps'] = [{ key: 'received', state: 'done', at: l.createdAt, names: [] }];
  if (l.firstContactAt) steps.push({ key: 'in_progress', state: 'done', at: l.firstContactAt, names: [] });
  if (!['received', 'in_progress', 'closed'].includes(l.status)) steps.push({ key: l.status, state: 'done', at: null, names: [] });
  if (l.closedAt || l.status === 'closed') steps.push({ key: 'closed', state: 'done', at: l.closedAt, names: [] });
  return { step: l.status, steps, presentedTo: [], retained: null, cancelledBy: null, callbackBy: null };
}

/** Étape en pastille : texte toujours écrit, jamais la couleur seule. */
export function PastilleEtape({ step, label }: { step: LeadStep; label?: string }) {
  const d = useDictionary();
  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${LEAD_STEPS_DEFAULT[step].tone}`}>{label ?? words(d, { key: step }).label}</span>;
}
