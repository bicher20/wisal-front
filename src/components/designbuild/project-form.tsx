'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Checkbox, CheckboxGroup, Input, TextArea, TextField, toast } from '@heroui/react';
import { ErreurChamp, Form } from '@/components/forms/form';
import { AccordsFormulaire } from '@/components/consents/accords-formulaire';
import { Label } from '@/components/ui/field-label';
import { useAccords } from '@/lib/consents';
import { RattacherProjet } from '@/components/cabinet/rattacher-projet';
import { useChampRepris, useRattachement } from '@/lib/cabinet/rattachement';
import { useProjetAdresse } from '@/lib/cabinet/adresse';
import { FieldError } from '@/components/forms/field-error';
import { ArrowLeft, CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { FieldSelect } from '@/components/academy/field-select';
import { ApiError, clientFetch } from '@/lib/api';
import { focusFirstError } from '@/lib/first-error';
import { mad, RUBRIC_COPY } from '@/lib/designbuild/format';
import { sizeState } from '@/lib/designbuild/mesures';
import { formatDeadline } from '@/lib/format';
import type { DesignBuildMeta, Rubric } from '@/lib/designbuild/types';
import { Unavailable } from '@/components/unavailable';
import { pathWithSearch, useMe } from '@/lib/session';
import { useCities } from '@/lib/content/use-dictionary';
import { villeConnue, type lirePrefillProjet } from '@/lib/projet/prefill';
import { msg } from '@/lib/content/shared';

type Props = { rubric: Rubric; meta: DesignBuildMeta; wishedPro?: { id: string; name: string } | null; listingId?: string | null; prefill?: ReturnType<typeof lirePrefillProjet> };

/** Erreurs de validation de l'API ramenées au dernier segment du chemin (details.surfaceM2 → surfaceM2). */
function errorsByField(e: unknown): Record<string, string> {
  if (!(e instanceof ApiError) || !Array.isArray(e.details)) return {};
  const out: Record<string, string> = {};
  for (const i of e.details as { path?: (string | number)[]; message?: string }[]) {
    const k = [...(i.path ?? [])].reverse().find((p) => typeof p === 'string');
    if (typeof k === 'string' && i.message && !out[k]) out[k] = i.message;
  }
  return out;
}

/** Étapes du formulaire : un titre et la raison des questions posées. La dernière montre tout avant l'envoi. */
const STEPS = [
  { title: msg('form.projet.etape_local', 'Votre local'), why: msg('form.projet.etape_local_raison', 'La ville sert à choisir des professionnels proches. Local pas encore trouvé ? Vous pouvez quand même envoyer votre demande.') },
  { title: msg('form.projet.etape_besoins', 'Vos besoins'), why: msg('form.projet.etape_besoins_raison', 'Plus la demande est précise, plus les propositions sont comparables.') },
  { title: msg('form.projet.etape_budget', 'Budget et calendrier'), why: msg('form.projet.etape_budget_raison', 'Un ordre de grandeur suffit : il évite les propositions hors de portée.') },
  { title: msg('form.projet.etape_envoi', 'Vérifier et envoyer'), why: msg('form.projet.etape_envoi_raison', 'Relisez votre demande. Vous pouvez encore tout modifier.') },
] as const;
const LAST = STEPS.length - 1;

/** Ce qui se passe après l'envoi : les mêmes phrases avant et après, et rien qui parte sans accord nommé. `avant` : date limite du rappel. */
function Ensuite({ avant, fin }: { avant?: string | null; fin?: string }) {
  const { t: tf } = useDictionary();
  const lignes = [
    avant ? tf('suivi.rappel_avant', 'Un conseiller vous rappelle avant le {date}.', { date: formatDeadline(avant) }) : tf('form.projet.ensuite_rappel', 'Un conseiller Wisal lit votre demande et vous rappelle {rappel}.'),
    tf('form.projet.ensuite_sans_coordonnees', 'Wisal présente votre projet à des professionnels : ils lisent la ville, la surface, les fauteuils, le budget et les prestations voulues, pas vos coordonnées.'),
    tf('form.projet.ensuite_accord', 'Vous acceptez ceux que vous voulez, un par un. Sans votre accord, vos coordonnées, votre message et vos fichiers ne partent pas.'),
    ...(fin ? [fin] : []),
  ];
  return (
    <ol className="mt-3 flex flex-col gap-3">
      {lignes.map((t, i) => (
        <li key={i} className="flex gap-3 text-base text-ink">
          <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-ink">{i + 1}</span>
          <span className="pt-0.5">{t}</span>
        </li>
      ))}
    </ol>
  );
}
/** Étape d'un champ refusé par l'API, pour y ramener la personne. */
const STEP_OF: Record<string, number> = { city: 0, premises: 0, surfaceM2: 0, chairs: 0, services: 1, trades: 1, needsRadiology: 1, hasPlans: 1, message: 1, timeline: 2, budgetMad: 2 };

const int = (v: FormDataEntryValue | undefined) => (v === undefined || v === '' ? undefined : Math.round(Number(v)));

/**
 * Brief de conception (Design) ou demande de devis travaux (Build).
 * Sans compte : coordonnées demandées, pas de fichiers (comme Habitissimo / Travaux.com).
 * Avec compte : la demande apparaît dans l'espace, où l'on peut joindre plans et photos.
 * Quatre étapes courtes dans UN formulaire : les champs des autres étapes sont cachés, jamais retirés (rien n'est perdu en
 * revenant en arrière, y compris avec le bouton Retour du navigateur). Rien de plus n'est obligatoire qu'avant.
 * La demande arrive à l'équipe Wisal, qui choisit les professionnels : rien n'est envoyé automatiquement.
 */
export function ProjectForm({ rubric, meta, wishedPro, listingId, prefill }: Props) {
  const { t: tf, tm } = useDictionary();
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const { data: me, isPending, refetch, unreadable } = useMe();
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Ville reprise d'une annonce seulement si elle figure dans la liste proposée ; le visiteur la change à son gré
  const lien = useRattachement();
  const adresse = useProjetAdresse();
  const ville = useChampRepris<string | null>(villeConnue(prefill?.ville, CITIES) ?? undefined, villeConnue(lien.projet?.city ?? undefined, CITIES), null);
  const city = ville.value;
  const texte = (n: number | null | undefined) => n?.toString();
  const surface = useChampRepris<string>(texte(prefill?.surface), texte(lien.projet?.surfaceM2), '');
  const fauteuils = useChampRepris<string>(texte(prefill?.fauteuils), texte(lien.projet?.chairs), '');
  const budget = useChampRepris<string>(texte(prefill?.budget), texte(lien.projet?.budgetMad), '');
  const repris = !!(villeConnue(prefill?.ville, CITIES) || prefill?.surface) && (!!listingId || !(adresse || prefill?.depuisProjet));
  const [timeline, setTimeline] = useState<string | null>(null);
  const [premises, setPremises] = useState<string | null>(listingId ? 'found_on_wisal' : null);
  const mesures = sizeState(meta, rubric, premises);
  const [items, setItems] = useState<string[]>([]);
  const [flag, setFlag] = useState(false);
  const accords = useAccords(rubric, wishedPro ? [wishedPro.id] : []);
  const [done, setDone] = useState<{ id: string; reference: string; callbackBy?: string | null; email?: string } | null>(null);
  const [step, setStep] = useState(0);
  /** Valeurs lues dans le formulaire en arrivant au récapitulatif. */
  const [typed, setTyped] = useState<Record<string, string>>({});
  const box = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  /** Première étape qui a un champ obligatoire vide ou refusé (récapitulatif si tout est rempli). */
  const incomplete = () => {
    const form = box.current?.closest('form');
    if (!form) return 0;
    const wrong = (n: number) => (n === 1 && rubric === 'build' && !items.length) || (n === 2 && !timeline) || [...form.querySelectorAll<HTMLInputElement>(`[data-etape="${n}"] :is(input, select, textarea)`)].some((el) => !el.validity.valid);
    return [0, 1, 2].find(wrong) ?? LAST;
  };
  const reachable = useRef(incomplete);
  useEffect(() => {
    reachable.current = incomplete;
  });
  /** Étape inscrite dans l'entrée d'historique affichée, sans en ajouter une. */
  const mark = (n: number) => window.history.replaceState({ ...(window.history.state as object | null), etapeProjet: n }, '');
  const copy = RUBRIC_COPY[rubric];
  const options = rubric === 'design' ? meta.designServices : meta.buildTrades;
  // Retour après connexion sur la même adresse, paramètres compris (?ville=, ?surface=, ?annonce=, ?pro=) : rien n'est à ressaisir
  const search = useSearchParams().toString();
  const suite = pathWithSearch(copy.requestPath, search);

  const send = useMutation({
    mutationFn: (body: Record<string, unknown>) => clientFetch<{ id: string; reference: string; callbackBy?: string | null }>('/api/projects', { body }),
    onSuccess: () => lien.envoye(),
    onError: (e) => {
      lien.refuse(e);
      if (accords.refused(e)) return;
      const refused = errorsByField(e);
      setErrors(refused);
      const first = Math.min(...Object.keys(refused).map((k) => STEP_OF[k] ?? LAST));
      if (first < LAST) {
        // Le formulaire amène déjà au champ refusé : le titre de l'étape ne reprend pas le focus
        moved.current = false;
        setStep(first);
      }
      toast.danger(e instanceof ApiError ? e.message : tf('form.projet.envoi_impossible_reessayez', 'Envoi impossible. Réessayez.'));
    },
  });

  // Chaque étape est une entrée de l'historique : « Retour » du navigateur ramène à l'étape d'avant, pas hors du formulaire.
  // Page rechargée : la saisie est perdue, l'étape inscrite ne vaut plus rien ; jamais au-delà de la première étape incomplète
  useEffect(() => {
    if ((window.history.state as { etapeProjet?: number } | null)?.etapeProjet) mark(0);
    const onPop = (e: PopStateEvent) => {
      const asked = Number((e.state as { etapeProjet?: number } | null)?.etapeProjet ?? 0);
      const n = Math.min(asked, reachable.current());
      if (n !== asked) mark(n);
      moved.current = true;
      setStep(n);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    if (!moved.current) return;
    box.current?.scrollIntoView({ block: 'start' });
    box.current?.querySelector<HTMLElement>('#etape-projet')?.focus({ preventScroll: true });
  }, [step]);
  /** Envoi arrêté par un champ d'une étape cachée : son étape s'ouvre, puis le focus y va. */
  const bringTo = (n: number) => {
    moved.current = false;
    mark(n);
    setStep(n);
    requestAnimationFrame(() => {
      const form = box.current?.closest('form');
      if (form) focusFirstError(form);
    });
  };
  useEffect(() => {
    const form = box.current?.closest('form');
    // Un champ caché ne peut pas recevoir le focus : le navigateur arrêterait l'envoi sans rien dire
    const onInvalid = () => {
      const n = incomplete();
      if (n < step) bringTo(n);
    };
    form?.addEventListener('invalid', onInvalid, true);
    return () => form?.removeEventListener('invalid', onInvalid, true);
  });
  const go = (n: number) => {
    moved.current = true;
    window.history.pushState({ ...(window.history.state as object | null), etapeProjet: n }, '');
    setStep(n);
  };

  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  if (isPending || lien.attente) return <div className="h-[640px] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;

  if (done)
    return (
      <div className="flex flex-col items-start gap-5 rounded-[var(--radius)] bg-card p-6 shadow-card sm:p-8">
        <div role="status" className="flex flex-col items-start gap-3">
          <CheckCircle size={40} weight="fill" className="text-ok" aria-hidden />
          <h2 className="text-xl font-bold text-brand-ink sm:text-2xl">{tf('form.projet.demande', 'Demande')}{' '}{done.reference} {' '}{tf('form.projet.envoyee', 'envoyée')}</h2>
          {done.email && <p className="text-subtle">{tf('form.projet.une_confirmation_part_a', 'Une confirmation part à')}{' '}{done.email}.</p>}
        </div>
        <div>
          <h3 className="font-semibold text-brand-ink">{tf('form.projet.la_suite', 'Et maintenant ?')}</h3>
          <Ensuite avant={done.callbackBy} fin={me ? tf('form.projet.suite_3_espace', 'Vous êtes prévenu à chaque proposition et vous les comparez dans votre espace.') : tf('form.projet.suite_3_email', 'Leurs propositions vous arrivent par e-mail. Avec un compte, vous les comparez au même endroit.')} />
        </div>
        {me ? (
          <Link href={`/espace/projets/demandes/${done.id}`} className="inline-flex h-12 items-center rounded-full bg-brand px-6 font-semibold text-white">
            {tf('form.projet.suivre_et_joindre', 'Suivre ma demande et joindre des plans')}
          </Link>
        ) : (
          <Link href={`/inscription?suite=${encodeURIComponent('/espace/projets')}`} className="inline-flex min-h-12 items-center rounded-full bg-brand px-6 py-2 font-semibold text-white">
            {tf('form.projet.creer_un_compte_pour_suivre_la_demande', 'Créer un compte pour suivre la demande et joindre des fichiers')}</Link>
        )}
      </div>
    );

  const pasEncore = tf('form.projet.pas_encore', 'Je ne sais pas encore');
  const name = (table: Record<string, string>, v: string | null) => (v ? (table[v] ?? v) : null);
  const recap: { step: number; rows: [string, string | null][] }[] = [
    {
      step: 0,
      rows: [
        [tf('form.projet.ville', 'Ville'), city],
        [tf('form.projet.votre_local', 'Votre local'), name(meta.premises, premises)],
        [tf('form.projet.surface_m', 'Surface (m²)'), typed.surfaceM2 || (mesures.searching ? pasEncore : null)],
        [tf('form.projet.nombre_de_fauteuils', 'Nombre de fauteuils'), typed.chairs || (mesures.searching ? pasEncore : null)],
      ],
    },
    {
      step: 1,
      rows: [
        [rubric === 'design' ? tf('form.projet.recap_prestations', 'Prestations') : tf('form.projet.corps_de_metier', 'Corps de métier'), items.map((i) => options[i] ?? i).join(', ') || null],
        [rubric === 'design' ? tf('form.projet.recap_radiologie', 'Salle de radiologie') : tf('form.projet.recap_plans', 'Plans d’aménagement'), flag ? tf('form.projet.recap_oui', 'Oui') : null],
        [tf('form.projet.recap_precisions', 'Précisions'), typed.message?.trim() || null],
      ],
    },
    {
      step: 2,
      rows: [
        [tf('form.projet.demarrage_souhaite', 'Démarrage souhaité'), name(meta.timelines, timeline)],
        [tf('form.projet.recap_budget', 'Budget indicatif'), typed.budgetMad ? mad(Number(typed.budgetMad)) : null],
      ],
    },
  ];
  /** Contenu d'une étape : caché hors de son tour, toujours présent dans le formulaire. */
  const only = (n: number) => (step === n ? 'flex flex-col gap-5' : 'hidden');

  return (
    <Form
      protege={!send.isPending && !send.isSuccess}
      saisie={{ nom: 'projet', pour: [rubric, wishedPro?.id, listingId].join() }}
      data-stats-form={rubric === 'design' ? 'amenagement' : 'travaux'}
      data-stats-etape={step + 1}
      validationErrors={errors}
      className="flex flex-col gap-6 rounded-[var(--radius)] bg-card p-5 shadow-card sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        const local: Record<string, string> = {};
        if (step === 0 && !city) local.city = tf('form.projet.erreur_ville', 'Choisissez la ville du cabinet.');
        if (step === 2 && !timeline) local.timeline = tf('form.projet.erreur_delai', 'Indiquez quand vous souhaitez démarrer.');
        if (step === 0 && !premises) local.premises = tf('form.projet.erreur_local', 'Indiquez où en est votre local.');
        if (step === 1 && rubric === 'build' && !items.length) local.trades = tf('form.projet.erreur_metiers', 'Choisissez au moins un corps de métier.');
        setErrors(local);
        if (Object.keys(local).length) return;
        if (step < LAST) {
          setTyped(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, String(v)])));
          return go(step + 1);
        }
        const details =
          rubric === 'design'
            ? { surfaceM2: int(f.surfaceM2), chairs: int(f.chairs), budgetMad: int(f.budgetMad), timeline, premises, services: items, needsRadiology: flag }
            : { surfaceM2: int(f.surfaceM2), chairs: int(f.chairs), budgetMad: int(f.budgetMad), timeline, premises, trades: items, hasPlans: flag };
        const body: Record<string, unknown> = {
          rubric,
          details,
          city,
          message: String(f.message ?? '').trim() || undefined,
          listingId: listingId ?? undefined,
          wishedProfileIds: wishedPro ? [wishedPro.id] : [],
          ...accords.body(),
          ...lien.corps(),
          source: { landingPage: window.location.pathname, utmSource: new URLSearchParams(window.location.search).get('utm_source') ?? undefined },
        };
        if (!me) Object.assign(body, { name: f.name, email: f.email, phone: f.phone, website: f.website || undefined });
        send.mutate(body, { onSuccess: (r) => setDone({ ...r, email: me ? undefined : String(f.email) }) });
      }}
    >
      <div ref={box} className="scroll-mt-24">
        <p className="text-sm font-semibold text-brand">{tf('form.projet.etape_n', 'Étape {n} sur {total}', { n: step + 1, total: STEPS.length })}</p>
        <div aria-hidden className="mt-2 grid grid-cols-4 gap-1.5">
          {STEPS.map((_, i) => <span key={i} className={`h-1.5 rounded-full ${i <= step ? 'bg-brand' : 'bg-surface-tertiary'}`} />)}
        </div>
        <h2 id="etape-projet" tabIndex={-1} className="mt-5 text-xl font-bold text-brand-ink !outline-none sm:text-2xl">{tm(STEPS[step]!.title)}</h2>
        <p className="mt-1.5 text-base text-subtle">{tm(STEPS[step]!.why)}</p>
      </div>

      {wishedPro && step === 0 && (
        <p className="rounded-xl bg-brand-soft px-4 py-3 text-base text-brand-ink">
          {tf('form.projet.vous_avez_choisi', 'Vous avez choisi')}{' '}<strong>{wishedPro.name}</strong>{tf('form.projet.l_equipe_wisal_lui_transmet_votre', '. L’équipe Wisal lui présente votre projet en priorité. Il n’a vos coordonnées que si vous l’acceptez.')}</p>
      )}
      {repris && step === 0 && (
        <p className="rounded-xl bg-page px-4 py-3 text-base text-subtle" data-testid="projet-prerempli">
          {tf('form.projet.repris_de_l_annonce', 'Informations reprises de l’annonce : vous pouvez les modifier.')}</p>
      )}

      <div data-etape={0} className={only(0)}>
        <RattacherProjet lien={lien} repris={[ville.repris && tf('projet.repris.ville', 'ville'), surface.repris && tf('projet.repris.surface', 'surface'), fauteuils.repris && tf('projet.repris.fauteuils', 'fauteuils'), budget.repris && tf('projet.repris.budget', 'budget')]} />
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldSelect label={tf('form.projet.ville', 'Ville')} value={city} onChange={ville.set} options={CITIES.map((c) => [c, c])} />
            <ErreurChamp>{errors.city}</ErreurChamp>
          </div>
          <div>
            <FieldSelect label={tf('form.projet.votre_local', 'Votre local')} value={premises} onChange={setPremises} options={Object.entries(meta.premises)} />
            <ErreurChamp>{errors.premises}</ErreurChamp>
          </div>
          <TextField name="surfaceM2" type="number" isRequired={mesures.required('surfaceM2')} value={surface.value} onChange={surface.set}>
            <Label optional={mesures.searching}>{tf('form.projet.surface_m', 'Surface (m²)')}</Label>
            <Input min={10} max={5000} inputMode="numeric" placeholder={tf('form.projet.ex_120', 'Ex. : 120')} />
            <FieldError />
          </TextField>
          <TextField name="chairs" type="number" isRequired={mesures.required('chairs')} value={fauteuils.value} onChange={fauteuils.set}>
            <Label optional={mesures.searching || rubric === 'build'}>{tf('form.projet.nombre_de_fauteuils', 'Nombre de fauteuils')}</Label>
            <Input min={1} max={50} inputMode="numeric" placeholder={tf('form.projet.ex_2', 'Ex. : 2')} />
            <FieldError />
          </TextField>
        </div>
        <p role="status" className="text-base text-subtle empty:hidden" data-testid="projet-mesures">
          {mesures.searching ? tf('form.projet.local_cherche', 'Local pas encore trouvé : laissez vide ce que vous ne savez pas encore.') : mesures.chosen ? tf('form.projet.local_choisi', 'Votre local est choisi : ces chiffres permettent aux professionnels de vous faire une proposition juste.') : ''}
        </p>
      </div>

      <div data-etape={1} className={only(1)}>
        <CheckboxGroup value={items} onChange={setItems} name={rubric === 'design' ? 'services' : 'trades'}>
          <Label className="text-base font-semibold text-ink">{rubric === 'design' ? tf('form.projet.ce_dont_vous_avez_besoin_facultatif', 'Ce dont vous avez besoin (facultatif)') : tf('form.projet.corps_de_metier', 'Corps de métier')}</Label>
          <div className="mt-2 grid gap-x-4 sm:grid-cols-2 [&_[data-slot=checkbox]]:mt-0">
            {Object.entries(options).map(([v, l]) => (
              <Checkbox key={v} value={v} className="min-h-11">
                <Checkbox.Content className="text-base text-ink">
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  {l}
                </Checkbox.Content>
              </Checkbox>
            ))}
          </div>
          <ErreurChamp>{errors.trades}</ErreurChamp>
        </CheckboxGroup>
        <Checkbox isSelected={flag} onChange={setFlag} className="min-h-11 border-t border-line pt-4">
          <Checkbox.Content className="text-base text-ink">
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            {rubric === 'design' ? tf('form.projet.le_cabinet_aura_une_salle_de_radiologie', 'Le cabinet aura une salle de radiologie (panoramique, cone beam)') : tf('form.projet.j_ai_deja_des_plans_d_amenagement', 'J’ai déjà des plans d’aménagement')}
          </Checkbox.Content>
        </Checkbox>
        <TextField name="message" maxLength={3000}>
          <Label>{tf('form.projet.precisions_facultatif', 'Précisions (facultatif)')}</Label>
          <TextArea rows={4} placeholder={rubric === 'design' ? tf('form.projet.style_souhaite_nombre_de_salles', 'Style souhaité, nombre de salles, contraintes du local…') : tf('form.projet.travaux_a_prevoir_etat_du_local_acces', 'Travaux à prévoir, état du local, accès, horaires possibles…')} />
          <FieldError />
        </TextField>
      </div>

      <div data-etape={2} className={only(2)}>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <FieldSelect label={tf('form.projet.demarrage_souhaite', 'Démarrage souhaité')} value={timeline} onChange={setTimeline} options={Object.entries(meta.timelines)} isRequired={step >= 2} />
            <ErreurChamp>{errors.timeline}</ErreurChamp>
          </div>
          <TextField name="budgetMad" type="number" value={budget.value} onChange={budget.set}>
            <Label>{tf('form.projet.budget_indicatif_en_mad_facultatif', 'Budget indicatif en MAD (facultatif)')}</Label>
            <Input min={0} inputMode="numeric" placeholder={tf('form.projet.ex_400_000', 'Ex. : 400 000')} />
            <FieldError />
          </TextField>
        </div>
      </div>

      {step === LAST && (
        <div className="flex flex-col divide-y divide-line rounded-[1.25rem] bg-page px-5" data-testid="projet-recap">
          {recap.map((g) => (
            <section key={g.step} className="py-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-brand-ink">{tm(STEPS[g.step]!.title)}</h3>
                <button type="button" onClick={() => go(g.step)} aria-label={tf('form.projet.modifier_etape', 'Modifier : {etape}', { etape: tm(STEPS[g.step]!.title) })} className="min-h-11 text-base font-semibold text-brand hover:underline">{tf('form.projet.modifier', 'Modifier')}</button>
              </div>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {g.rows.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm text-subtle">{k}</dt>
                    <dd className={`whitespace-pre-line break-words ${v ? 'font-medium text-ink' : 'text-subtle-2'}`}>{v ?? tf('form.projet.non_precise', 'Non précisé')}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}

      {!me && (
        <fieldset className={step === LAST ? 'grid gap-4 sm:grid-cols-3' : 'hidden'}>
          <legend className="mb-3 text-base font-semibold text-ink">{tf('form.projet.vos_coordonnees', 'Vos coordonnées')}</legend>
          <TextField name="name" isRequired={step === LAST} minLength={2} maxLength={120} autoComplete="name">
            <Label>{tf('form.projet.nom_complet', 'Nom complet')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField name="phone" type="tel" isRequired={step === LAST} autoComplete="tel">
            <Label>{tf('form.projet.telephone', 'Téléphone')}</Label>
            <Input placeholder={tf('form.projet.ex_06_12_34_56_78', 'Ex. : 06 12 34 56 78')} />
            <FieldError />
          </TextField>
          <TextField name="email" type="email" isRequired={step === LAST} autoComplete="email">
            <Label>{tf('form.projet.email', 'Email')}</Label>
            <Input placeholder={tf('form.projet.vous_exemple_ma', 'vous@exemple.ma')} />
            <FieldError />
          </TextField>
          <p className="text-sm text-subtle sm:col-span-3">
            {tf('form.projet.pour_joindre_plans_et_photos', 'Pour joindre plans et photos,')}{' '}<Link href={`/connexion?suite=${encodeURIComponent(suite)}`} className="font-semibold text-brand-ink hover:underline">{tf('form.projet.connectez_vous', 'connectez-vous')}</Link> {' '}{tf('form.projet.les_fichiers_sont_analyses_puis_reserves', ': les fichiers sont analysés puis réservés aux professionnels choisis par Wisal.')}</p>
        </fieldset>
      )}
      {/* Piège à robots : invisible et ignoré par les lecteurs d'écran */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {tf('form.projet.site_web', 'Site web')}<input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className={step === LAST ? 'flex flex-col gap-4' : 'hidden'}>
        <AccordsFormulaire accords={accords} />
        <section aria-labelledby="ensuite-projet" className="rounded-2xl bg-page p-5">
          <h3 id="ensuite-projet" className="text-base font-semibold text-brand-ink">{tf('form.projet.ensuite', 'Ce qui va se passer')}</h3>
          <Ensuite />
        </section>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        {step > 0 ? (
          <Button variant="ghost" onPress={() => go(step - 1)} className="h-12 text-brand-ink"><ArrowLeft size={18} aria-hidden /> {tf('form.projet.retour', 'Retour')}</Button>
        ) : (
          <p className="text-sm text-subtle">{tf('form.projet.gratuit', 'Gratuit et sans engagement pour les dentistes.')}</p>
        )}
        <Button type="submit" isPending={send.isPending} className="h-13 w-full bg-brand px-8 font-semibold text-white shadow-cta sm:w-auto">
          {step < LAST ? tf('form.projet.continuer', 'Continuer') : rubric === 'design' ? tf('form.projet.envoyer_mon_projet', 'Envoyer mon projet') : tf('form.projet.envoyer_ma_demande_de_devis', 'Envoyer ma demande de devis')}
        </Button>
      </div>
    </Form>
  );
}
