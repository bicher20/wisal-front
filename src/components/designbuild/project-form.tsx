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
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { FieldSelect } from '@/components/academy/field-select';
import { ApiError, clientFetch } from '@/lib/api';
import { RUBRIC_COPY } from '@/lib/designbuild/format';
import type { DesignBuildMeta, Rubric } from '@/lib/designbuild/types';
import { Unavailable } from '@/components/unavailable';
import { pathWithSearch, useMe } from '@/lib/session';
import { useCities } from '@/lib/content/use-dictionary';
import { villeConnue, type lirePrefillProjet } from '@/lib/projet/prefill';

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

const int = (v: FormDataEntryValue | undefined) => (v === undefined || v === '' ? undefined : Math.round(Number(v)));

/**
 * Brief de conception (Design) ou demande de devis travaux (Build).
 * Sans compte : coordonnées demandées, pas de fichiers (comme Habitissimo / Travaux.com).
 * Avec compte : la demande apparaît dans l'espace, où l'on peut joindre plans et photos.
 * La demande arrive à l'équipe Wisal, qui choisit les professionnels : rien n'est envoyé automatiquement.
 */
export function ProjectForm({ rubric, meta, wishedPro, listingId, prefill }: Props) {
  const { t: tf } = useDictionary();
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
  const [items, setItems] = useState<string[]>([]);
  const [flag, setFlag] = useState(false);
  const accords = useAccords(rubric, wishedPro ? [wishedPro.id] : []);
  const [done, setDone] = useState<{ id: string; reference: string; email?: string } | null>(null);
  const copy = RUBRIC_COPY[rubric];
  const options = rubric === 'design' ? meta.designServices : meta.buildTrades;
  // Retour après connexion sur la même adresse, paramètres compris (?ville=, ?surface=, ?annonce=, ?pro=) : rien n'est à ressaisir
  const search = useSearchParams().toString();
  const suite = pathWithSearch(copy.requestPath, search);

  const send = useMutation({
    mutationFn: (body: Record<string, unknown>) => clientFetch<{ id: string; reference: string }>('/api/projects', { body }),
    onSuccess: () => lien.envoye(),
    onError: (e) => {
      lien.refuse(e);
      if (accords.refused(e)) return;
      setErrors(errorsByField(e));
      toast.danger(e instanceof ApiError ? e.message : tf('form.projet.envoi_impossible_reessayez', 'Envoi impossible. Réessayez.'));
    },
  });

  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  if (isPending || lien.attente) return <div className="h-[640px] animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;

  if (done)
    return (
      <div className="flex flex-col items-start gap-3 rounded-[var(--radius)] shadow-card bg-card p-6 " role="status">
        <CheckCircle size={40} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-xl font-bold text-brand-ink">{tf('form.projet.demande', 'Demande')}{' '}{done.reference} {' '}{tf('form.projet.envoyee', 'envoyée')}</h2>
        <p className="text-sm text-subtle">
          {tf('form.projet.l_equipe_wisal_etudie_votre_projet_et_le', 'L’équipe Wisal étudie votre projet et le transmet aux professionnels les plus adaptés')}{tf('form.projet.vous_recevez_leurs_propositions', '. Vous recevez leurs propositions')}{' '}{me ? tf('form.projet.dans_votre_espace', 'dans votre espace') : tf('form.projet.par_email', 'par email')}.
        </p>
        {me ? (
          <Link href={`/espace/projets/demandes/${done.id}`} className="inline-flex h-11 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white">
            {rubric === 'build' ? tf('form.projet.ajouter_des_plans_ou_photos', 'Ajouter des plans ou photos') : tf('form.projet.suivre_mon_projet', 'Suivre mon projet')}
          </Link>
        ) : (
          <>
            {done.email && <p className="text-sm text-subtle">{tf('form.projet.une_confirmation_part_a', 'Une confirmation part à')}{' '}{done.email}.</p>}
            <Link href={`/inscription?suite=${encodeURIComponent('/espace/projets')}`} className="inline-flex h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page">
              {tf('form.projet.creer_un_compte_pour_suivre_la_demande', 'Créer un compte pour suivre la demande et joindre des fichiers')}</Link>
          </>
        )}
      </div>
    );

  return (
    <Form
      protege={!send.isPending && !send.isSuccess}
      saisie={{ nom: 'projet', pour: [rubric, wishedPro?.id, listingId].join() }}
      validationErrors={errors}
      className="flex flex-col gap-5 rounded-[var(--radius)] shadow-card bg-card p-5  sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        const local: Record<string, string> = {};
        if (!city) local.city = tf('form.projet.erreur_ville', 'Choisissez la ville du cabinet.');
        if (!timeline) local.timeline = tf('form.projet.erreur_delai', 'Indiquez quand vous souhaitez démarrer.');
        if (!premises) local.premises = tf('form.projet.erreur_local', 'Indiquez où en est votre local.');
        if (rubric === 'build' && !items.length) local.trades = tf('form.projet.erreur_metiers', 'Choisissez au moins un corps de métier.');
        setErrors(local);
        if (Object.keys(local).length) return;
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
      {wishedPro && (
        <p className="rounded-xl bg-brand-soft px-3 py-2 text-sm text-brand-ink">
          {tf('form.projet.vous_avez_choisi', 'Vous avez choisi')}{' '}<strong>{wishedPro.name}</strong>{tf('form.projet.l_equipe_wisal_lui_transmet_votre', '. L’équipe Wisal lui transmet votre demande en priorité.')}</p>
      )}

      {repris && (
        <p className="rounded-xl bg-page px-3 py-2 text-sm text-subtle" data-testid="projet-prerempli">
          {tf('form.projet.repris_de_l_annonce', 'Informations reprises de l’annonce : vous pouvez les modifier.')}</p>
      )}

      <RattacherProjet lien={lien} repris={[ville.repris && tf('projet.repris.ville', 'ville'), surface.repris && tf('projet.repris.surface', 'surface'), fauteuils.repris && tf('projet.repris.fauteuils', 'fauteuils'), budget.repris && tf('projet.repris.budget', 'budget')]} />

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-base font-semibold text-ink">{tf('form.projet.votre_cabinet', 'Votre cabinet')}</legend>
        <div>
          <FieldSelect label={tf('form.projet.ville', 'Ville')} value={city} onChange={ville.set} options={CITIES.map((c) => [c, c])} />
          <ErreurChamp>{errors.city}</ErreurChamp>
        </div>
        <TextField name="surfaceM2" type="number" isRequired value={surface.value} onChange={surface.set}>
          <Label>{tf('form.projet.surface_m', 'Surface (m²)')}</Label>
          <Input min={10} max={5000} inputMode="numeric" placeholder={tf('form.projet.ex_120', 'Ex. : 120')} />
          <FieldError />
        </TextField>
        <TextField name="chairs" type="number" isRequired={rubric === 'design'} value={fauteuils.value} onChange={fauteuils.set}>
          <Label>{tf('form.projet.nombre_de_fauteuils', 'Nombre de fauteuils')}{rubric === 'build' ? tf('form.projet.facultatif', ' (facultatif)') : ''}</Label>
          <Input min={1} max={50} inputMode="numeric" placeholder={tf('form.projet.ex_2', 'Ex. : 2')} />
          <FieldError />
        </TextField>
        <TextField name="budgetMad" type="number" value={budget.value} onChange={budget.set}>
          <Label>{tf('form.projet.budget_indicatif_en_mad_facultatif', 'Budget indicatif en MAD (facultatif)')}</Label>
          <Input min={0} inputMode="numeric" placeholder={tf('form.projet.ex_400_000', 'Ex. : 400 000')} />
          <FieldError />
        </TextField>
        <div>
          <FieldSelect label={tf('form.projet.demarrage_souhaite', 'Démarrage souhaité')} value={timeline} onChange={setTimeline} options={Object.entries(meta.timelines)} />
          <ErreurChamp>{errors.timeline}</ErreurChamp>
        </div>
        <div>
          <FieldSelect label={tf('form.projet.votre_local', 'Votre local')} value={premises} onChange={setPremises} options={Object.entries(meta.premises)} />
          <ErreurChamp>{errors.premises}</ErreurChamp>
        </div>
      </fieldset>

      <CheckboxGroup value={items} onChange={setItems} name={rubric === 'design' ? 'services' : 'trades'}>
        <Label className="text-base font-semibold text-ink">{rubric === 'design' ? tf('form.projet.ce_dont_vous_avez_besoin_facultatif', 'Ce dont vous avez besoin (facultatif)') : tf('form.projet.corps_de_metier', 'Corps de métier')}</Label>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {Object.entries(options).map(([v, l]) => (
            <Checkbox key={v} value={v}>
              <Checkbox.Content className="text-sm text-ink">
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

      <Checkbox isSelected={flag} onChange={setFlag}>
        <Checkbox.Content className="text-sm text-ink">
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

      {!me && (
        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-3 text-base font-semibold text-ink">{tf('form.projet.vos_coordonnees', 'Vos coordonnées')}</legend>
          <TextField name="name" isRequired minLength={2} maxLength={120} autoComplete="name">
            <Label>{tf('form.projet.nom_complet', 'Nom complet')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField name="phone" type="tel" isRequired autoComplete="tel">
            <Label>{tf('form.projet.telephone', 'Téléphone')}</Label>
            <Input placeholder={tf('form.projet.ex_06_12_34_56_78', 'Ex. : 06 12 34 56 78')} />
            <FieldError />
          </TextField>
          <TextField name="email" type="email" isRequired autoComplete="email">
            <Label>{tf('form.projet.email', 'Email')}</Label>
            <Input placeholder={tf('form.projet.vous_exemple_ma', 'vous@exemple.ma')} />
            <FieldError />
          </TextField>
          <p className="text-xs text-subtle-2 sm:col-span-3">
            {tf('form.projet.pour_joindre_plans_et_photos', 'Pour joindre plans et photos,')}{' '}<Link href={`/connexion?suite=${encodeURIComponent(suite)}`} className="font-semibold text-brand-ink hover:underline">{tf('form.projet.connectez_vous', 'connectez-vous')}</Link> {' '}{tf('form.projet.les_fichiers_sont_analyses_puis_reserves', ': les fichiers sont analysés puis réservés aux professionnels choisis par Wisal.')}</p>
        </fieldset>
      )}
      {/* Piège à robots : invisible et ignoré par les lecteurs d'écran */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {tf('form.projet.site_web', 'Site web')}<input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <AccordsFormulaire accords={accords} />
      <p className="text-sm text-subtle">{tf('form.projet.professionnels_sans_coordonnees', 'Les autres professionnels choisis par Wisal reçoivent votre projet sans vos coordonnées ni vos fichiers, et vous répondent par Wisal. Vous pourrez ensuite accepter ceux que vous voulez, un par un.')}</p>

      <Button type="submit" isPending={send.isPending} className="h-12 w-full bg-brand font-semibold text-white sm:w-auto sm:self-start sm:px-8">
        {rubric === 'design' ? tf('form.projet.envoyer_mon_projet', 'Envoyer mon projet') : tf('form.projet.envoyer_ma_demande_de_devis', 'Envoyer ma demande de devis')}
      </Button>
      <p className="text-xs text-subtle-2">{tf('form.projet.service_gratuit_pour_les_dentistes_vos', 'Service gratuit pour les dentistes. Vos informations sont lues par l’équipe Wisal avant toute transmission.')}</p>
    </Form>
  );
}
