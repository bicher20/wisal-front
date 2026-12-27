'use client';

import { Button, toast } from '@heroui/react';
import { ArrowLeft, CheckCircle, Info, MapPin, PencilSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fuseauMaroc } from '@/lib/fuseau';
import { ApiError, clientFetch } from '@/lib/api';
import { focusFirstError } from '@/lib/first-error';
import { formatPrice } from '@/lib/format';
import type { ImmoMeta } from '@/lib/immo/types';
import { takeState, trackState } from '@/lib/kept-input';
import { apiFieldErrors, avecToutesLesImages, PUBLISHER_TYPES, vraies, type OwnListing } from '@/lib/publish/api';
import { estVraiePhoto } from '@/lib/media/origine';
import { patchClearing } from '@/lib/publish/clear';
import { canCreate, defaultPriceUnit, EMPTY_DRAFT, FLAGS, fromListing, onlyChanged, STATUS as STATUS_DEFAULT, STEPS, stepForField, toPayload, validateStep, type Draft, type Errors, type StepKey } from '@/lib/publish/form';
import { readLocal, writeLocal } from '@/lib/publish/local-draft';
import { mergeDraft, type Conflict } from '@/lib/publish/merge-draft';
import { defaultPublishAs, isValidChoice, publishAsBody, publishingOrgs } from '@/lib/publish/publish-as';
import { Unavailable } from '@/components/unavailable';
import { loginHref, useMe } from '@/lib/session';
import { Choice, LongText, Segmented, Text, Toggle } from './fields';
import { NotCleared } from './not-cleared';
import { PublishAs } from './publish-as';
import { PhotoManager } from './photo-manager';
import { LocationPicker } from '@/components/geo/location-picker';
import type { ConfirmedLocation } from '@/lib/geo/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useCities } from '@/lib/content/use-dictionary';
import { ChoixVersions } from '@/components/forms/choix-versions';

/** Libellés courts des transactions ; modifiables dans l'admin (Libellés et listes > Formulaires et filtres). */
// @dictionnaire option.transaction_courte
const SHORT_TX_DEFAULT: Record<string, string> = { rent: 'Location', sale: 'Vente', lease_transfer: 'Cession de bail', part_time: 'Temps partiel' };
const OTHER_CITY = '__autre__';
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const timeOf = (d: Date) => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: fuseauMaroc(d) }).format(d);

/**
 * Dépôt d'annonce Immo en 6 étapes (comme Leboncoin, Avito, Mubawab) :
 * Bien → Localisation → Détails → Photos → Prix et contact → Récapitulatif.
 * Étapes 1 à 3 gardées dans le navigateur, puis brouillon créé côté Wisal et enregistré automatiquement.
 */
export function PublishWizard({ editSlug }: { editSlug: string | null }) {
  const { t: tf } = useDictionary();
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const PUBLISH_CITIES = useCities();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const STATUS = Object.fromEntries(Object.entries(STATUS_DEFAULT).map(([k, v]) => [k, { ...v, label: dictionary.label('statut.annonce', k, v.label), hint: dictionary.description('statut.annonce', k, v.hint) }]));
  const router = useRouter();
  const qc = useQueryClient();
  const { data: me, isPending: mePending, refetch, unreadable } = useMe();
  const meta = useQuery({ queryKey: ['immo-meta'], queryFn: () => clientFetch<ImmoMeta>('/api/immo/meta'), staleTime: Infinity });

  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [step, setStep] = useState(0);
  const [listing, setListing] = useState<OwnListing | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [coordsDirty, setCoordsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Photos en cours d'envoi : ni « Continuer » ni envoi en vérification avant la fin. */
  const [sending, setSending] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [cityOther, setCityOther] = useState(false);
  const [pickerKey, setPickerKey] = useState(0);
  const [pinPending, setPinPending] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const lastSaved = useRef<string>('');
  /** Dernière version enregistrée côté Wisal : un champ qui y figure et qui est vidé doit être effacé, pas omis (A01-16). */
  const savedDraft = useRef<Draft | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  /** Modifications retrouvées après une session expirée, pas encore enregistrées. */
  const [restored, setRestored] = useState(false);
  /** Brouillon tel que retrouvé : rien ne s'enregistre tout seul tant que la personne n'y a pas touché (V3). */
  const [untouched, setUntouched] = useState<Draft | null>(null);
  const [found, setFound] = useState<Conflict[]>([]);
  // Champ réécrit depuis par la personne : elle a déjà choisi
  const conflicts = found.filter((c) => (Object.keys(c.saved) as (keyof Draft)[]).every((k) => same(draft[k], c.saved[k])));

  const allowed = !!me && (me.kind === 'staff' || PUBLISHER_TYPES.has(me.accountType));
  // parcours-16 : structure vérifiée par l'équipe → l'annonce est publiée tout de suite, le bouton le dit
  // (seulement si l'annonce est au nom d'une structure vérifiée : une fois créée, l'annonce le dit elle-même)
  const trusted = !!listing?.verified;
  // Au nom de qui publier : question posée à la création seulement ; une structure quittée depuis n'est plus proposée
  const orgs = editSlug || listing ? [] : publishingOrgs(me);
  // Réponse donnée et encore valable. Sinon la question est (re)posée : proposition par défaut si elle n'a jamais été vue,
  // aucun choix d'avance si la structure choisie a été quittée.
  const answered = isValidChoice(orgs, draft.publishAs);
  const publishAs = answered ? draft.publishAs! : draft.publishAs ? '' : defaultPublishAs(orgs);

  // Garde : connexion obligatoire
  useEffect(() => {
    if (!mePending && !unreadable && !me) router.replace(loginHref(editSlug ? `/immo/publier?annonce=${editSlug}` : '/immo/publier'));
  }, [mePending, unreadable, me, router, editSlug]);

  const refresh = useCallback(async (slug: string) => {
    const l = avecToutesLesImages(await clientFetch<OwnListing>(`/api/immo/listings/${encodeURIComponent(slug)}`));
    setListing(l);
    return l;
  }, []);

  // Chargement : annonce à modifier, sinon brouillon local
  useEffect(() => {
    if (!me || loaded) return;
    let cancel = false;
    (async () => {
      if (editSlug) {
        try {
          const l = await refresh(editSlug);
          if (cancel) return;
          if (!l.status) throw new ApiError(403, 'FORBIDDEN', tf('form.immo.vous_ne_pouvez_pas_modifier', 'Vous ne pouvez pas modifier cette annonce.'));
          const saved = fromListing(l);
          const back = takeState<{ base: Draft; draft: Draft; step: number }>(`annonce:${l.id}`, me.id);
          // Seulement ce que la personne avait changé : le reste a pu être corrigé depuis (V2, V3)
          const { draft: d, conflicts: both } = back ? mergeDraft(back.base, back.draft, saved) : { draft: saved, conflicts: [] };
          setDraft(d);
          if (back) {
            setRestored(!same(d, saved));
            setUntouched(d);
            setFound(both);
            setCoordsDirty(!same([d.lat, d.lng], [saved.lat, saved.lng]));
          }
          setCityOther(!!d.city && !PUBLISH_CITIES.includes(d.city));
          lastSaved.current = JSON.stringify(toPayload(saved, { includeCoords: false }));
          savedDraft.current = saved;
          setStep(back ? back.step : l.photos.length ? 5 : 3);
        } catch (e) {
          toast.danger(e instanceof ApiError ? e.message : tf('form.immo.annonce_introuvable', 'Annonce introuvable.'));
          router.replace('/espace/annonces');
          return;
        }
      } else {
        const local = readLocal(me.id);
        if (local) {
          const saved: Draft = { ...EMPTY_DRAFT, ...local.draft };
          setDraft(saved);
          setStep(local.step);
          setCityOther(!!saved.city && !PUBLISH_CITIES.includes(saved.city));
        }
      }
      if (!cancel) setLoaded(true);
    })();
    return () => {
      cancel = true;
    };
  }, [me, loaded, editSlug, refresh, router]);

  const key = STEPS[step]!.key;
  // Position déjà confirmée (brouillon ou annonce existante) : le choix s'ouvre sur « Position confirmée »
  const confirmedValue = useMemo<ConfirmedLocation | null>(
    () =>
      draft.locationConfirmed && draft.lat !== null && draft.lng !== null
        ? { lat: draft.lat, lng: draft.lng, city: draft.city, district: draft.district || null, address: null, method: draft.placeId ? 'autocomplete' : 'manual', placeId: draft.placeId, confirmedAt: '' }
        : null,
    // Valeur initiale seulement : ensuite le composant gère lui-même son état
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pickerKey, loaded, key],
  );
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const [showAlert, setShowAlert] = useState(false);
  /** Erreurs affichées sous les champs + message en tête d'étape (pas de notification qui masquerait les boutons sur mobile). */
  const flagErrors = useCallback((e: Errors) => {
    setErrors(e);
    setShowAlert(true);
    window.setTimeout(() => {
      const title = document.getElementById('etape');
      if (!title?.parentElement || !focusFirstError(title.parentElement)) title?.scrollIntoView({ block: 'center' });
    }, 60);
  }, [setErrors]);

  const account = me?.id;
  // Brouillon local tant que l'annonce n'existe pas côté Wisal
  useEffect(() => {
    if (account && loaded && !listing && !editSlug) writeLocal(account, { draft, step: Math.min(step, 2) });
  }, [draft, step, loaded, listing, editSlug, account]);

  // Annonce déjà créée : une session expirée ne perd pas ce qui n'est pas encore enregistré (en ligne, rien ne part tout seul)
  useEffect(() => {
    if (!listing || !loaded || submitted) return;
    return trackState(`annonce:${listing.id}`, () => {
      const base = savedDraft.current;
      if (!base || (!conflicts.length && same(draft, base))) return null;
      // Choix pas encore fait : les deux versions sont gardées, il sera reposé
      return { base: Object.assign({}, base, ...conflicts.map((c) => c.base)) as Draft, draft: Object.assign({}, draft, ...conflicts.map((c) => c.mine)) as Draft, step };
    });
  }, [listing, loaded, submitted, draft, step, conflicts]);

  const status = listing?.status ?? 'draft';
  // Une annonce en ligne modifiée repasse en vérification : pas d'enregistrement automatique dans ce cas
  const autosave = !!listing && ['draft', 'rejected', 'pending_review'].includes(status);

  const save = useCallback(
    async (d: Draft, opts: { silent?: boolean } = {}) => {
      if (!listing) return true;
      const sig = JSON.stringify(toPayload(d, { includeCoords: coordsDirty }));
      const whole = toPayload(d, { includeCoords: coordsDirty, saved: savedDraft.current });
      const payload = savedDraft.current ? onlyChanged(whole, toPayload(savedDraft.current, { includeCoords: true })) : whole;
      // Repère retiré : seul le corps comparé à la version enregistrée le montre
      if (sig === lastSaved.current && !(payload.lat === null && !refused.includes('lat'))) return true;
      if (!Object.keys(payload).length) return true;
      setSaving(true);
      try {
        const r = await patchClearing(`/api/immo/my-listings/${listing.id}`, payload);
        lastSaved.current = sig;
        setRestored(false);
        setRefused(r.refused);
        // Un champ non effacé garde sa valeur enregistrée : elle sera de nouveau à effacer au prochain envoi
        const kept = r.refused.map((x) => x.replace('details.', '')) as (keyof Draft)[];
        savedDraft.current = { ...d, ...Object.fromEntries(kept.map((k) => [k, savedDraft.current?.[k]])) };
        setSavedAt(new Date());
        return true;
      } catch (e) {
        const fe = apiFieldErrors(e);
        if (!opts.silent) {
          const first = Object.keys(fe)[0];
          if (first) {
            setStep(STEPS.findIndex((s) => s.key === stepForField(first)));
            flagErrors(fe);
          } else toast.danger(e instanceof ApiError ? e.message : tf('form.immo.enregistrement_impossible', 'Enregistrement impossible.'));
        }
        return false;
      } finally {
        setSaving(false);
      }
    },
    [listing, coordsDirty, flagErrors, refused],
  );

  // Enregistrement automatique (1,5 s après la dernière saisie), seulement si les étapes remplies sont valides
  const waiting = conflicts.length > 0 || draft === untouched;
  useEffect(() => {
    if (!autosave || waiting || !canCreate(draft) || Object.keys(validateStep('prix', draft)).length) return;
    const t = window.setTimeout(() => void save(draft, { silent: true }), 1500);
    return () => window.clearTimeout(t);
  }, [draft, autosave, waiting, save]);

  const scrollTop = () => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  async function next() {
    if (key === 'photos' && sending) return;
    const e = validateStep(key, draft, vraies(listing));
    // Repère posé mais pas confirmé : rien n'est enregistré tant que l'annonceur n'a pas confirmé
    if (key === 'localisation' && pinPending) e.lat = tf('form.immo.confirmez_la_position', 'Confirmez la position sur la carte, ou retirez le repère.');
    if (orgs.length && (key === 'bien' ? !publishAs : key === 'details' && !answered)) {
      // Brouillon repris plus loin sans réponse valable : retour à la question avant de créer l'annonce
      setStep(0);
      flagErrors({ ...e, publishAs: tf('form.publication.choisissez_au_nom_de_qui', 'Choisissez au nom de qui publier.') });
      return;
    }
    if (Object.keys(e).length) {
      flagErrors(e);
      return;
    }
    setShowAlert(false);
    // Étape validée : la proposition affichée devient la réponse de la personne
    if (key === 'bien' && orgs.length) setDraft((d) => ({ ...d, publishAs }));
    if (key === 'details' && !listing) {
      // Création du brouillon côté Wisal : nécessaire pour envoyer les photos
      setSaving(true);
      try {
        const r = await clientFetch<{ id: string; slug: string; status: string }>('/api/immo/my-listings', { body: { ...toPayload(draft, { includeCoords: true }), ...publishAsBody(orgs, publishAs) } });
        await refresh(r.slug);
        lastSaved.current = JSON.stringify(toPayload(draft, { includeCoords: coordsDirty }));
        savedDraft.current = draft;
        setCoordsDirty(false);
        setSavedAt(new Date());
        if (account) writeLocal(account, null);
        void qc.invalidateQueries({ queryKey: ['my-listings'] });
      } catch (err) {
        // Structure refusée (quittée entre-temps) : le compte est relu, la question sera reposée
        if (err instanceof ApiError && err.status === 403) void qc.invalidateQueries({ queryKey: ['me'] });
        const fe = apiFieldErrors(err);
        const first = Object.keys(fe)[0];
        if (first) {
          setStep(STEPS.findIndex((s) => s.key === stepForField(first)));
          flagErrors(fe);
        } else toast.danger(err instanceof ApiError ? err.message : tf('form.immo.creation_impossible_reessayez', 'Création impossible. Réessayez.'));
        return;
      } finally {
        setSaving(false);
      }
    } else if (autosave && !(await save(draft))) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    scrollTop();
  }

  function back() {
    setStep((s) => Math.max(0, s - 1));
    scrollTop();
  }

  function goTo(i: number) {
    // On ne saute pas une étape non remplie ; les photos exigent que le brouillon existe
    for (let s = 0; s < i; s++) {
      const k = STEPS[s]!.key;
      if (Object.keys(validateStep(k, draft, vraies(listing))).length) return;
    }
    if (i >= 3 && !listing) return;
    setStep(i);
    scrollTop();
  }

  async function submit() {
    if (!listing || sending) return;
    // Deux versions d'un champ : la personne choisit avant d'envoyer
    if (conflicts.length) return void document.getElementById('versions')?.focus();
    for (const s of STEPS.slice(0, 5)) {
      const e = validateStep(s.key, draft, vraies(listing));
      if (Object.keys(e).length) {
        setStep(STEPS.findIndex((x) => x.key === s.key));
        flagErrors(e);
        return;
      }
    }
    setSaving(true);
    try {
      if (!(await save(draft))) return;
      let finalStatus = status;
      if (['draft', 'rejected'].includes(status)) {
        const r = await clientFetch<{ status: string }>(`/api/immo/my-listings/${listing.id}/submit`, { method: 'POST' });
        finalStatus = r.status;
      } else {
        const l = await refresh(listing.slug);
        finalStatus = l.status;
      }
      if (account) writeLocal(account, null);
      void qc.invalidateQueries({ queryKey: ['my-listings'] });
      setSubmitted(finalStatus);
      scrollTop();
    } catch (e) {
      toast.danger(e instanceof ApiError ? e.message : tf('form.immo.envoi_impossible_reessayez', 'Envoi impossible. Réessayez.'));
    } finally {
      setSaving(false);
    }
  }

  const SHORT_TX = dictionary.record('option.transaction_courte', SHORT_TX_DEFAULT);
  const txOptions = useMemo<[string, string][]>(() => Object.keys(meta.data?.transactions ?? SHORT_TX).map((k) => [k, SHORT_TX[k] ?? meta.data?.transactions[k] ?? k]), [meta.data, SHORT_TX]);
  const catOptions = useMemo<[string, string][]>(() => Object.entries(meta.data?.categories ?? {}), [meta.data]);
  const unitOptions = useMemo<[string, string][]>(() => {
    const all = meta.data?.priceUnits ?? { month: tf('form.immo.unite_mois', 'par mois'), total: tf('form.immo.unite_total', 'prix total'), half_day: tf('form.immo.unite_demi_journee', 'par demi-journée') };
    const allowedUnits = draft.transaction === 'sale' || draft.transaction === 'lease_transfer' ? ['total'] : draft.transaction === 'part_time' ? ['half_day', 'month'] : ['month', 'total'];
    return allowedUnits.map((u) => [u, all[u] ?? u]);
  }, [meta.data, draft.transaction, tf]);

  if (unreadable) return <div className="mx-auto max-w-[960px] px-4 py-8"><Unavailable onRetry={() => void refetch()} /></div>;
  if (mePending || !me || !loaded) return <div className="mx-auto h-[70vh] max-w-[960px] animate-pulse px-4 py-8" aria-busy />;

  if (!allowed)
    return (
      <div className="mx-auto max-w-[640px] px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-brand-ink">{tf('form.immo.publier_une_annonce_immobiliere', 'Publier une annonce immobilière')}</h1>
        <p className="mt-3 text-subtle">{tf('form.immo.la_publication_d_annonces_immobilieres', 'La publication d’annonces immobilières est ouverte aux chirurgiens-dentistes, aux propriétaires et aux agences. Votre profil actuel ne le permet pas.')}</p>
        <p className="mt-2 text-subtle">{tf('form.immo.une_erreur_de_profil_ecrivez_a_l_equipe', 'Une erreur de profil ? Écrivez à l’équipe Wisal, elle le corrige pour vous.')}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/espace/messages" className="rounded-full bg-brand px-4 py-2.5 font-semibold text-white">{tf('form.immo.ecrire_a_l_equipe_wisal', 'Écrire à l’équipe Wisal')}</Link>
          <Link href="/immo" className="rounded-xl border border-line px-4 py-2.5 font-semibold text-ink">{tf('form.immo.voir_les_annonces', 'Voir les annonces')}</Link>
        </div>
      </div>
    );

  const notCleared = (
    <NotCleared
      refused={refused}
      labels={{
        district: tf('form.immo.quartier', 'Quartier'),
        addressPrivate: tf('form.immo.adresse_exacte_privee', 'Adresse exacte (privée)'),
        lat: tf('form.immo.position_sur_la_carte', 'Position sur la carte'),
        price: tf('form.immo.prix', 'Prix'),
        'details.floor': tf('form.immo.etage', 'Étage'),
        'details.roomsPossible': tf('form.immo.salles_possibles', 'Salles possibles'),
        'details.electricalPowerKva': tf('form.immo.puissance_electrique', 'Puissance électrique'),
        'details.monthlyCharges': tf('form.immo.charges_mensuelles', 'Charges mensuelles'),
        'details.depositMonths': tf('form.immo.caution', 'Caution'),
        'details.availableFrom': tf('form.immo.disponible_a_partir_du', 'Disponible à partir du'),
      }}
    />
  );

  const VERSION_LABELS: Partial<Record<Conflict['unit'], string>> = {
    position: tf('form.immo.version_ville_position', 'Ville et position sur la carte'),
    transaction: tf('form.immo.version_transaction_prix', 'Type de transaction et prix'),
    category: tf('form.immo.type_de_bien', 'Type de bien'),
    district: tf('form.immo.quartier', 'Quartier'),
    addressPrivate: tf('form.immo.adresse_exacte_privee', 'Adresse exacte (privée)'),
    title: tf('form.immo.titre_de_l_annonce', 'Titre de l’annonce'),
    description: tf('form.immo.description', 'Description'),
    surfaceM2: tf('form.immo.surface', 'Surface'),
    floor: tf('form.immo.etage', 'Étage'),
    roomsPossible: tf('form.immo.salles_possibles', 'Salles possibles'),
    electricalPowerKva: tf('form.immo.puissance_electrique', 'Puissance électrique'),
    monthlyCharges: tf('form.immo.charges_mensuelles', 'Charges mensuelles'),
    depositMonths: tf('form.immo.caution', 'Caution'),
    availableFrom: tf('form.immo.disponible_a_partir_du', 'Disponible à partir du'),
  };
  const versionLabel = (c: Conflict) => VERSION_LABELS[c.unit] ?? '';
  const versionText = (d: Partial<Draft>) => {
    const { city, lat, transaction, price, priceUnit, category } = d;
    if (city !== undefined) return [city, lat !== null && tf('form.immo.version_repere', 'repère posé')].filter(Boolean).join(', ');
    if (transaction !== undefined) return [SHORT_TX[transaction] ?? transaction, price && formatPrice(Number(price), priceUnit ?? null)].filter(Boolean).join(', ');
    if (category !== undefined) return meta.data?.categories[category] ?? category;
    return String(Object.values(d)[0] ?? '');
  };
  const choose = (unit: string, mine: boolean) => {
    const c = conflicts.find((x) => x.unit === unit);
    setFound((all) => all.filter((x) => x.unit !== unit));
    setUntouched(null);
    if (!c || !mine) return;
    setDraft((d) => ({ ...d, ...c.mine }));
    if (c.unit !== 'position') return;
    setCityOther(!!c.mine.city && !PUBLISH_CITIES.includes(c.mine.city));
    setCoordsDirty(c.mine.lat !== null);
    setPickerKey((k) => k + 1);
  };

  if (submitted && listing) {
    const st = STATUS[submitted] ?? STATUS.pending_review!;
    return (
      <div ref={top} className="mx-auto max-w-[640px] px-4 py-16" role="status">
        <CheckCircle size={48} weight="fill" className="text-ok" aria-hidden />
        <h1 className="mt-4 text-3xl font-bold text-brand-ink">{submitted === 'published' ? tf('form.immo.votre_annonce_est_en_ligne', 'Votre annonce est en ligne') : tf('form.immo.annonce_envoyee_en_verification', 'Annonce envoyée en vérification')}</h1>
        <p className="mt-3 text-subtle">{submitted === 'published' ? tf('form.immo.votre_structure_est_verifiee_l_annonce', 'Votre structure est vérifiée : l’annonce est publiée immédiatement pour 60 jours.') : tf('form.immo.envoyee_suite', '{statut} Vous recevez une notification dès qu’elle est en ligne.', { statut: st.hint })}</p>
        <div className="mt-4 empty:hidden">{notCleared}</div>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link href="/espace/annonces" className="rounded-full bg-brand px-4 py-2.5 font-semibold text-white">{tf('form.immo.voir_mes_annonces', 'Voir mes annonces')}</Link>
          <Link href={`/immo/annonce/${listing.slug}`} className="rounded-xl border border-line px-4 py-2.5 font-semibold text-ink">{tf('form.immo.apercu_de_l_annonce', 'Aperçu de l’annonce')}</Link>
          <button
            type="button"
            onClick={() => {
              // parcours-16 : nouvelle annonce vierge (ni brouillon précédent, ni « Brouillon enregistré à … »)
              setListing(null);
              savedDraft.current = null;
              setFound([]);
              setUntouched(null);
              setRefused([]);
              setDraft(EMPTY_DRAFT);
              setStep(0);
              setSubmitted(null);
              setSavedAt(null);
              setErrors({});
              setCityOther(false);
              setCoordsDirty(false);
              setPickerKey((k) => k + 1);
              lastSaved.current = '';
              if (account) writeLocal(account, null);
              router.replace('/immo/publier');
            }}
            className="rounded-xl px-4 py-2.5 font-semibold text-brand-ink hover:underline"
          >
            {tf('form.immo.publier_une_autre_annonce', 'Publier une autre annonce')}</button>
        </div>
      </div>
    );
  }

  const st = STATUS[status];
  return (
    <div ref={top} className="mx-auto max-w-[960px] scroll-mt-20 px-4 pb-32 pt-6 sm:px-6 lg:pb-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={editSlug ? '/espace/annonces' : '/immo'} className="inline-flex items-center gap-1 text-sm text-subtle hover:text-ink">
            <ArrowLeft size={14} aria-hidden /> {editSlug ? tf('form.immo.mes_annonces', 'Mes annonces') : tf('form.immo.immobilier', 'Immobilier')}
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-brand-ink sm:text-3xl">{editSlug ? tf('form.immo.modifier_l_annonce', 'Modifier l’annonce') : tf('form.immo.publier_une_annonce_immobiliere', 'Publier une annonce immobilière')}</h1>
        </div>
        <p className="text-xs text-subtle-2" aria-live="polite">
          {saving ? tf('form.immo.enregistrement', 'Enregistrement…') : savedAt ? tf('form.immo.brouillon_enregistre_a', 'Brouillon enregistré à {heure}', { heure: timeOf(savedAt) }) : listing ? '' : tf('form.immo.brouillon_garde_jusqu_a_deconnexion', 'Brouillon gardé sur cet appareil jusqu’à votre déconnexion')}
        </p>
      </div>

      {listing && st && status !== 'draft' && (
        <div className={`mb-6 flex gap-3 rounded-[var(--radius)] p-4 text-sm ${status === 'rejected' ? 'border-danger/30 bg-danger/5' : 'shadow-card bg-card'}`}>
          {status === 'rejected' ? <WarningCircle size={20} className="shrink-0 text-danger" aria-hidden /> : <Info size={20} className="shrink-0 text-brand" aria-hidden />}
          <div>
            <p className="font-semibold text-ink">{tf('form.immo.statut', 'Statut :')}{' '}{st.label}</p>
            {status === 'rejected' && listing.rejectionReason && <p className="mt-1 text-ink">{tf('form.immo.motif_de_l_equipe_wisal', 'Motif de l’équipe Wisal :')}{' '}{listing.rejectionReason}</p>}
            <p className="mt-1 text-subtle">{['published', 'expired'].includes(status) ? tf('form.immo.vos_modifications_seront_reverifiees_par', 'Vos modifications seront revérifiées par l’équipe Wisal avant d’être en ligne (sauf structure vérifiée).') : st.hint}</p>
          </div>
        </div>
      )}

      {restored && <p role="status" className="mb-6 rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{tf('site.commun.saisie_retrouvee', 'Votre session avait expiré : votre saisie est revenue. Vérifiez-la avant d’envoyer.')}</p>}
      <div className="mb-6 empty:hidden"><ChoixVersions id="versions" items={conflicts.map((c) => ({ key: c.unit, label: versionLabel(c), mine: versionText(c.mine) }))} onChoose={choose} /></div>
      <div className="mb-6 empty:hidden">{notCleared}</div>

      <Stepper step={step} onGo={goTo} canReach={(i) => i < 3 || !!listing} />

      <section
        aria-labelledby="etape"
        className="mt-6 rounded-[var(--radius)] shadow-card bg-card p-5 sm:p-8"
        onFocus={(e) => {
          // Mobile : la barre « Continuer » est fixée en bas ; on garde le champ actif au centre de l'écran
          const t = e.target as HTMLElement;
          if (window.innerWidth < 640 && t.matches('input, textarea')) window.setTimeout(() => t.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
        }}
      >
        <h2 id="etape" className="mb-6 scroll-mt-24 text-xl font-bold text-brand-ink">
          {STEPS[step]!.label}
        </h2>
        {showAlert && Object.values(errors).some(Boolean) && (
          <p role="alert" className="-mt-2 mb-6 flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
            <WarningCircle size={18} className="shrink-0" aria-hidden /> {' '}{tf('form.immo.corrigez_les_champs_signales_pour', 'Corrigez les champs signalés pour continuer.')}</p>
        )}

        {key === 'bien' && (
          <div className="flex flex-col gap-6">
            <PublishAs orgs={orgs} value={publishAs} onChange={(v) => set('publishAs', v)} error={errors.publishAs} />
            <Segmented label={tf('form.immo.type_de_transaction', 'Type de transaction')} value={draft.transaction} onChange={(v) => { set('transaction', v); if (!draft.priceUnit || v === 'sale' || v === 'lease_transfer') set('priceUnit', defaultPriceUnit(v)); }} options={txOptions} error={errors.transaction} />
            <Choice label={tf('form.immo.type_de_bien', 'Type de bien')} value={draft.category} onChange={(v) => set('category', v)} options={catOptions} error={errors.category} required placeholder={tf('form.immo.choisir_le_type_de_bien', 'Choisir le type de bien')} />
          </div>
        )}

        {key === 'localisation' && (
          <div className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Choice
                label={tf('form.immo.ville', 'Ville')}
                required
                value={cityOther ? OTHER_CITY : draft.city}
                onChange={(v) => {
                  if (v === OTHER_CITY) {
                    setCityOther(true);
                    set('city', '');
                  } else {
                    setCityOther(false);
                    set('city', v);
                  }
                  setDraft((d) => ({ ...d, lat: null, lng: null, placeId: null, locationConfirmed: false }));
                }}
                options={[...PUBLISH_CITIES.map((c) => [c, c] as [string, string]), [OTHER_CITY, tf('form.immo.autre_ville', 'Autre ville')]]}
                error={cityOther ? undefined : errors.city}
                placeholder={tf('form.immo.choisir_la_ville', 'Choisir la ville')}
              />
              {cityOther && <Text label={tf('form.immo.nom_de_la_ville', 'Nom de la ville')} required value={draft.city} onChange={(v) => set('city', v)} error={errors.city} maxLength={80} />}
              <Text label={tf('form.immo.quartier', 'Quartier')} value={draft.district} onChange={(v) => set('district', v)} error={errors.district} placeholder={tf('form.immo.ex_maarif_agdal_gueliz', 'Ex. : Maârif, Agdal, Guéliz')} maxLength={80} />
            </div>
            <Text label={tf('form.immo.adresse_exacte_privee', 'Adresse exacte (privée)')} value={draft.addressPrivate} onChange={(v) => set('addressPrivate', v)} error={errors.addressPrivate} hint={tf('form.immo.jamais_affichee_sur_le_site_elle_sert_a', 'Jamais affichée sur le site : elle sert à l’équipe Wisal pour organiser les visites.')} maxLength={300} autoComplete="street-address" />
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink">{tf('form.immo.position_sur_la_carte_facultatif', 'Position sur la carte (facultatif)')}</p>
                {(draft.lat !== null || pinPending) && (
                  <button type="button" onClick={() => { setDraft((d) => ({ ...d, lat: null, lng: null, placeId: null, locationConfirmed: false })); setCoordsDirty(false); setPinPending(false); setPickerKey((k) => k + 1); }} className="text-sm font-semibold text-brand-ink hover:underline">
                    {tf('form.immo.retirer_le_repere', 'Retirer le repère')}</button>
                )}
              </div>
              <LocationPicker
                key={pickerKey}
                controlled={{ city: draft.city.trim() || null, district: draft.district }}
                value={confirmedValue}
                onConfirm={(loc) => {
                  setDraft((d) => ({ ...d, lat: loc.lat, lng: loc.lng, placeId: loc.placeId, locationConfirmed: true }));
                  setErrors((e) => ({ ...e, lat: undefined }));
                  setCoordsDirty(true);
                }}
                onUnconfirm={() => setDraft((d) => ({ ...d, locationConfirmed: false }))}
                onPendingChange={setPinPending}
              />
              {errors.lat && <p data-erreur role="alert" className="mt-2 text-sm font-medium text-danger">{errors.lat}</p>}
              <p className="mt-2 flex items-start gap-1.5 text-xs text-subtle">
                <MapPin size={14} className="mt-px shrink-0" aria-hidden />
                {tf('form.immo.cherchez_l_adresse_ou_touchez_la_carte', 'Cherchez l’adresse ou touchez la carte, ajustez le repère puis confirmez. Le site n’affiche qu’une zone approximative (environ 500 m).')}</p>
            </div>
          </div>
        )}

        {key === 'details' && (
          <div className="flex flex-col gap-5">
            <Text label={tf('form.immo.titre_de_l_annonce', 'Titre de l’annonce')} required value={draft.title} onChange={(v) => set('title', v)} error={errors.title} maxLength={120} hint={tf('form.immo.aide_titre', '{nombre} / 120 · Ex. : « Plateau médical de 120 m² avec trois salles possibles »', { nombre: draft.title.trim().length })} />
            <LongText label={tf('form.immo.description', 'Description')} required value={draft.description} onChange={(v) => set('description', v)} error={errors.description} maxLength={6000} rows={7} hint={tf('form.immo.aide_description', '{nombre} caractères (50 minimum) · Décrivez l’état, l’immeuble, l’accès, ce qui convient à un cabinet dentaire.', { nombre: draft.description.trim().length })} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Text label={tf('form.immo.surface', 'Surface')} required inputMode="numeric" suffix="m²" value={draft.surfaceM2} onChange={(v) => set('surfaceM2', v)} error={errors.surfaceM2} />
              <Text label={tf('form.immo.etage', 'Étage')} inputMode="numeric" value={draft.floor} onChange={(v) => set('floor', v)} error={errors.floor} hint={tf('form.immo.0_rez_de_chaussee', '0 = rez-de-chaussée')} />
              <Text label={tf('form.immo.salles_possibles', 'Salles possibles')} inputMode="numeric" value={draft.roomsPossible} onChange={(v) => set('roomsPossible', v)} error={errors.roomsPossible} />
              <Text label={tf('form.immo.puissance_electrique', 'Puissance électrique')} inputMode="decimal" suffix={tf('site.commun.kva', 'kVA')} value={draft.electricalPowerKva} onChange={(v) => set('electricalPowerKva', v)} error={errors.electricalPowerKva} />
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-ink">{tf('form.immo.caracteristiques', 'Caractéristiques')}</legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {FLAGS.map(([k, l]) => (
                  <Toggle key={k} label={l} on={draft.flags[k] === true} onChange={(v) => set('flags', { ...draft.flags, [k]: v })} />
                ))}
              </div>
            </fieldset>
            {!listing && <p className="rounded-xl bg-page p-3 text-sm text-subtle">{tf('form.immo.a_l_etape_suivante_votre_brouillon_est', 'À l’étape suivante, votre brouillon est enregistré sur votre compte : vous pourrez le reprendre depuis « Mes annonces ».')}</p>}
          </div>
        )}

        {key === 'photos' && listing && (
          <PhotoManager
            listingId={listing.id}
            photos={listing.photos}
            status={listing.status}
            onBusy={setSending}
            onChanged={async () => {
              await refresh(listing.slug);
              setErrors((e) => ({ ...e, photos: undefined }));
            }}
            error={errors.photos}
          />
        )}

        {key === 'prix' && (
          <div className="flex flex-col gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Text label={tf('form.immo.prix', 'Prix')} inputMode="numeric" suffix={tf('site.commun.mad', 'MAD')} value={draft.price} onChange={(v) => set('price', v)} error={errors.price} hint={tf('form.immo.laissez_vide_pour_prix_sur_demande', 'Laissez vide pour « Prix sur demande ».')} />
              <Choice label={tf('form.immo.unite_du_prix', 'Unité du prix')} value={draft.priceUnit || defaultPriceUnit(draft.transaction)} onChange={(v) => set('priceUnit', v)} options={unitOptions} error={errors.priceUnit} />
            </div>
            {draft.transaction === 'rent' && (
              <div className="grid gap-5 sm:grid-cols-2">
                <Text label={tf('form.immo.charges_mensuelles', 'Charges mensuelles')} inputMode="numeric" suffix={tf('site.commun.mad', 'MAD')} value={draft.monthlyCharges} onChange={(v) => set('monthlyCharges', v)} error={errors.monthlyCharges} />
                <Text label={tf('form.immo.caution', 'Caution')} inputMode="numeric" suffix={tf('site.commun.mois', 'mois')} value={draft.depositMonths} onChange={(v) => set('depositMonths', v)} error={errors.depositMonths} />
              </div>
            )}
            <div className="sm:max-w-xs">
              <Text label={tf('form.immo.disponible_a_partir_du', 'Disponible à partir du')} type="date" value={draft.availableFrom} onChange={(v) => set('availableFrom', v)} error={errors.availableFrom} />
            </div>
            <div className="rounded-[var(--radius)] border border-line bg-page p-4 text-sm">
              <p className="font-semibold text-ink">{tf('form.immo.comment_les_interesses_vous_contactent', 'Comment les intéressés vous contactent')}</p>
              <p className="mt-1 text-subtle">
                {listing?.contactMode === 'direct'
                  ? tf('form.immo.les_visiteurs_connectes_peuvent_afficher', 'Les visiteurs connectés peuvent afficher votre numéro et vous écrire.')
                  : tf('form.immo.les_demandes_arrivent_a_l_equipe_wisal', 'Les demandes arrivent à l’équipe Wisal, qui les qualifie et vous les transmet. Votre numéro n’est pas affiché publiquement.')}
              </p>
              <p className="mt-2 text-subtle">
                {tf('form.immo.numero_de_contact', 'Numéro de contact :')}{' '}<strong className="text-ink">{me.phone || tf('form.immo.non_renseigne', 'non renseigné')}</strong> ·{' '}
                <Link href="/espace/profil" className="font-semibold text-brand-ink hover:underline">{tf('form.immo.modifier', 'modifier')}</Link>
              </p>
            </div>
          </div>
        )}

        {key === 'recap' && listing && <Recap draft={draft} listing={listing} meta={meta.data} onEdit={goTo} />}

        <div data-bottom-bar="small" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:mt-8 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <div className="mx-auto flex max-w-[960px] items-center justify-between gap-3">
            {step > 0 ? (
              <Button variant="secondary" onPress={back} className="h-12">
                {tf('form.immo.retour', 'Retour')}</Button>
            ) : (
              <span />
            )}
            {key === 'recap' ? (
              <Button onPress={() => void submit()} isPending={saving || sending} className="h-12 bg-brand px-6 font-semibold text-white">
                {['draft', 'rejected'].includes(status)
                  ? trusted
                    ? tf('site.immo.publier_l_annonce', 'Publier l’annonce')
                    : tf('form.immo.envoyer_en_verification', 'Envoyer en vérification')
                  : tf('form.immo.enregistrer_les_modifications', 'Enregistrer les modifications')}
              </Button>
            ) : (
              <Button onPress={() => void next()} isPending={saving || (key === 'photos' && sending)} className="h-12 bg-brand px-6 font-semibold text-white">
                {key === 'details' && !listing ? tf('form.immo.enregistrer_et_continuer', 'Enregistrer et continuer') : tf('form.immo.continuer', 'Continuer')}
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Stepper({ step, onGo, canReach }: { step: number; onGo: (i: number) => void; canReach: (i: number) => boolean }) {
  const { t: tf } = useDictionary();
  return (
    <nav aria-label={tf('form.immo.etapes', 'Étapes')}>
      <p className="mb-2 text-sm text-subtle sm:hidden">
        {tf('form.immo.etape', 'Étape')}{' '}{step + 1} {' '}{tf('form.immo.sur', 'sur')}{' '}{STEPS.length} · <strong className="text-ink">{STEPS[step]!.label}</strong>
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-line sm:hidden" aria-hidden>
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>
      <ol className="hidden gap-2 sm:grid sm:grid-cols-6">
        {STEPS.map((s, i) => {
          const state = i < step ? 'done' : i === step ? 'current' : 'todo';
          return (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => onGo(i)}
                disabled={i > step && !canReach(i)}
                aria-current={state === 'current' ? 'step' : undefined}
                className="flex w-full flex-col gap-1.5 text-left disabled:cursor-not-allowed"
              >
                <span className={`h-1.5 rounded-full ${state === 'todo' ? 'bg-line' : 'bg-brand'}`} aria-hidden />
                <span className={`text-xs font-semibold ${state === 'current' ? 'text-brand-ink' : state === 'done' ? 'text-ink' : 'text-subtle-2'}`}>
                  {i + 1}. {s.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Recap({ draft, listing, meta, onEdit }: { draft: Draft; listing: OwnListing; meta: ImmoMeta | undefined; onEdit: (i: number) => void }) {
  const { t: tf } = useDictionary();
  const flags = FLAGS.filter(([k]) => draft.flags[k]).map(([, l]) => l);
  const price = draft.price.trim() ? formatPrice(Number(draft.price.replace(/\s/g, '')), draft.priceUnit || defaultPriceUnit(draft.transaction)) : tf('form.immo.prix_sur_demande', 'Prix sur demande');
  const rows: { step: number; title: string; lines: string[] }[] = [
    { step: 0, title: tf('form.immo.recap_bien', 'Bien'), lines: [`${meta?.transactions[draft.transaction] ?? draft.transaction} · ${meta?.categories[draft.category] ?? draft.category}`] },
    { step: 1, title: tf('form.immo.recap_localisation', 'Localisation'), lines: [[draft.district, draft.city].filter(Boolean).join(', '), draft.addressPrivate ? tf('form.immo.recap_adresse_privee', 'Adresse exacte renseignée (privée)') : tf('form.immo.recap_adresse_absente', 'Adresse exacte non renseignée'), draft.lat !== null ? tf('form.immo.recap_repere', 'Repère placé sur la carte') : tf('form.immo.recap_sans_repere', 'Pas de repère sur la carte')] },
    { step: 2, title: tf('form.immo.recap_details', 'Détails'), lines: [draft.title, `${draft.surfaceM2} m²${draft.roomsPossible ? tf('form.immo.recap_salles', ' · {nombre} salle(s) possible(s)', { nombre: draft.roomsPossible }) : ''}${draft.floor ? tf('form.immo.recap_etage', ' · étage {etage}', { etage: draft.floor }) : ''}`, flags.length ? flags.join(' · ') : tf('form.immo.recap_aucune_caracteristique', 'Aucune caractéristique cochée')] },
    { step: 3, title: tf('form.immo.recap_photos', 'Photos'), lines: [tf('form.immo.recap_nombre_photos', '{nombre} photo(s)', { nombre: vraies(listing) })] },
    { step: 4, title: tf('form.immo.recap_prix', 'Prix'), lines: [price, draft.availableFrom ? tf('form.immo.recap_disponible', 'Disponible à partir du {date}', { date: new Date(draft.availableFrom).toLocaleDateString('fr-FR') }) : tf('form.immo.recap_disponibilite', 'Disponibilité non précisée')] },
  ];
  return (
    <div className="flex flex-col gap-4">
      {vraies(listing) > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {listing.photos.filter(estVraiePhoto).slice(0, 5).map((p) => (
            // eslint-disable-next-line @next/next/no-img-element -- vignettes déjà optimisées par l'API (WebP 480 px)
            <img key={p.id} src={p.small} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" />
          ))}
        </div>
      )}
      <dl className="divide-y divide-line rounded-[var(--radius)] border border-line">
        {rows.map((r) => (
          <div key={r.title} className="flex items-start justify-between gap-4 p-4">
            <div className="min-w-0">
              <dt className="text-xs font-semibold uppercase tracking-wide text-subtle-2">{r.title}</dt>
              {r.lines.map((l, i) => (
                <dd key={i} className={`${i === 0 ? 'font-semibold text-ink' : 'text-sm text-subtle'} break-words`}>
                  {l}
                </dd>
              ))}
            </div>
            <button type="button" onClick={() => onEdit(r.step)} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
              <PencilSimple size={14} aria-hidden /> {' '}{tf('form.immo.modifier_2', 'Modifier')}</button>
          </div>
        ))}
      </dl>
      <p className="text-sm text-subtle">{tf('form.immo.en_envoyant_l_annonce_vous_confirmez', 'En envoyant l’annonce, vous confirmez être autorisé à la publier et que les informations sont exactes. L’équipe Wisal la vérifie avant sa mise en ligne (60 jours, prolongeable).')}</p>
    </div>
  );
}
