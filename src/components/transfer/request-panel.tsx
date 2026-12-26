'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Input, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { CaseAccord } from '@/components/consents/case-accord';
import { AccordsFormulaire } from '@/components/consents/accords-formulaire';
import { Label } from '@/components/ui/field-label';
import { mustReread, useAccords } from '@/lib/consents';
import { RattacherProjet } from '@/components/cabinet/rattacher-projet';
import { useRattachement } from '@/lib/cabinet/rattachement';
import { FieldError } from '@/components/forms/field-error';
import { CheckCircle, FolderOpen, LockKey } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Unavailable } from '@/components/unavailable';
import { ApiError, clientFetch, isApiUnavailable } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { loginHref, useMe } from '@/lib/session';
import { ACCESS_STATUS_DEFAULT } from '@/lib/transfer/access-status';
import { isRoomSuspended, type DataRoom, type MyAccessRequest, type Nda } from '@/lib/transfer/types';

import { CasePartage, PartageDemande, usePartageCedant } from './partage-cedant';

type Props = { listingId: string; slug: string; wanted: boolean; nda: Nda | null };

/**
 * Demande de dossier en 3 temps : présentation du projet → engagement de confidentialité (versionné) → envoi.
 * Ensuite : validation du profil par l'équipe Wisal, puis ouverture du dossier par le cédant.
 */
export function RequestPanel({ listingId, slug, wanted, nda }: Props) {
  const { t: tf } = useDictionary();
  const { data: me, isPending, refetch, unreadable } = useMe();
  const here = `/transfer/annonce/${slug}`;

  // Repreneur déjà approuvé : le dossier répond (sinon 403, ce qui est normal)
  const room = useQuery({
    queryKey: ['transfer-room', listingId],
    enabled: !!me,
    retry: false,
    queryFn: async () => {
      try {
        return await clientFetch<DataRoom>(`/api/transfer/listings/${listingId}/documents`);
      } catch (e) {
        if (e instanceof ApiError && (e.status === 403 || e.status === 404) && !isRoomSuspended(e)) return null;
        throw e;
      }
    },
  });

  // Demande déjà faite sur cette annonce : son état remplace le formulaire (l'API refuserait un second envoi)
  const requests = useQuery({ queryKey: ['my-transfer-requests'], enabled: !!me && !wanted, retry: false, queryFn: () => clientFetch<{ items: MyAccessRequest[] }>('/api/transfer/my-requests') });

  const request = requests.data?.items.find((r) => r.listingId === listingId);
  // Dossier refusé alors que la demande en mémoire est « accordée » : l'accès vient d'être fermé, la demande est relue
  const refused = room.data === null && request?.status === 'approved' && !request.suspended;
  const reread = requests.refetch;
  useEffect(() => {
    if (refused) void reread();
  }, [refused, reread]);

  if (isPending) return <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" />;

  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  if (wanted)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-brand-ink">{tf('site.cession.vous_cedez_un_cabinet_qui_correspond', 'Vous cédez un cabinet qui correspond ?')}</h2>
        <p className="text-sm text-subtle">{tf('site.cession.ce_repreneur_cherche_un_cabinet_l_equipe', 'Ce repreneur cherche un cabinet. L’équipe Wisal fait l’intermédiaire en toute confidentialité.')}</p>
        <Link href={me ? '/espace/messages' : loginHref('/espace/messages')} className="flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">
          {tf('site.cession.ecrire_a_l_equipe_wisal', 'Écrire à l’équipe Wisal')}</Link>
      </div>
    );

  if (!me)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-brand-ink">{tf('site.cession.recevoir_le_dossier_complet', 'Recevoir le dossier complet')}</h2>
        <p className="text-sm text-subtle">{tf('site.cession.identite_du_cabinet_adresse_chiffres', 'Identité du cabinet, adresse, chiffres détaillés et documents : réservés aux repreneurs identifiés qui acceptent l’engagement de confidentialité.')}</p>
        <Link href={loginHref(here)} className="flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">
          {tf('site.cession.se_connecter_pour_demander_le_dossier', 'Se connecter pour demander le dossier')}</Link>
        <Link href={`/inscription?suite=${encodeURIComponent(here)}`} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
          {tf('site.cession.creer_un_compte_gratuit', 'Créer un compte gratuit')}</Link>
      </div>
    );

  // Avant room.data : un dossier lu puis suspendu n'est plus ouvert
  if (isRoomSuspended(room.error)) return <RoomSuspended />;

  if (room.data)
    return (
      <div className="flex flex-col items-start gap-3">
        <FolderOpen size={34} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-brand-ink">{room.data.role === 'editor' ? tf('site.cession.votre_annonce', 'Votre annonce') : tf('site.cession.acces_au_dossier_accorde', 'Accès au dossier accordé')}</h2>
        <p className="text-sm text-subtle">{room.data.items.length}{' '}{room.data.items.length > 1 ? tf('site.cession.document_pluriel', 'documents') : tf('site.cession.document', 'document')}{' ' + tf('site.cession.dans_le_dossier', 'dans le dossier.')}</p>
        <Link href={`/transfer/dossier/${listingId}`} className="flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">
          {tf('site.cession.ouvrir_le_dossier', 'Ouvrir le dossier')}</Link>
        {request && <PartageDemande request={request} />}
      </div>
    );

  // isFetched pour le dossier : relu après une panne, il ne remplace pas le formulaire (la saisie serait perdue)
  if (!room.isFetched || requests.isPending) return <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" aria-busy />;
  if (request?.status === 'approved' && request.suspended) return <RoomSuspended />;
  if (request) return <RequestStatus request={request} refused={refused} />;
  // Panne à la relecture : la liste déjà lue suffit, le formulaire et sa saisie restent
  if (!requests.data && requests.isError && isApiUnavailable(requests.error)) return <Unavailable onRetry={() => void requests.refetch()} />;

  return <RequestForm listingId={listingId} nda={nda} />;
}

/** Accès déjà accordé, cession hors ligne : pas de nouvelle demande à faire. */
function RoomSuspended() {
  const { t: tf } = useDictionary();
  return (
    <div className="flex flex-col items-start gap-3">
      <LockKey size={34} className="text-subtle" aria-hidden />
      <h2 className="text-lg font-bold text-brand-ink">{tf('site.cession.dossier_suspendu', 'Dossier suspendu')}</h2>
      <p className="text-sm text-subtle">{tf('site.cession.dossier_suspendu_texte', 'Cette cession n’est pas en ligne pour le moment. Votre accès reprendra tout seul à sa remise en ligne.')}</p>
      <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">{tf('site.cession.suivre_mes_demandes', 'Suivre mes demandes')}</Link>
    </div>
  );
}

/** Demande déjà envoyée, refusée ou accès fermé : l'état réel, et le suivi dans l'espace du repreneur. */
function RequestStatus({ request: r, refused }: { request: MyAccessRequest; refused: boolean }) {
  const { t: tf, labels } = useDictionary();
  const closed = refused || r.status === 'declined';
  // Accordé, mais le dossier n'a pas pu être lu ici (panne) : on y mène quand même
  const open = !refused && r.status === 'approved';
  const st = labels('statut.acces_dossier', ACCESS_STATUS_DEFAULT)[r.status];
  return (
    <div className="flex flex-col items-start gap-3">
      <h2 className="text-lg font-bold text-brand-ink">{closed ? tf('site.cession.acces_ferme', 'Accès au dossier fermé') : open ? tf('site.cession.acces_au_dossier_accorde', 'Accès au dossier accordé') : tf('site.cession.demande_deja_envoyee', 'Demande déjà envoyée')}</h2>
      {!refused && <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>}
      {closed && <p className="text-sm text-subtle">{tf('site.cession.acces_ferme_texte', 'Votre demande n’a pas été retenue, ou votre accès a été fermé. Écrivez à l’équipe Wisal pour toute question.')}</p>}
      {(r.status === 'requested' || r.status === 'prequalified') && <p className="text-sm text-subtle">{tf('site.cession.votre_demande_est_en_cours_d_etude_vous', 'Votre demande est en cours d’étude : vous serez prévenu dès que le cédant ouvre son dossier.')}</p>}
      {open && (
        <Link href={`/transfer/dossier/${r.listingId}`} className="flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">
          {tf('site.cession.ouvrir_le_dossier', 'Ouvrir le dossier')}</Link>
      )}
      <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">{tf('site.cession.suivre_mes_demandes', 'Suivre mes demandes')}</Link>
      {!closed && <PartageDemande request={r} />}
      {!closed && <FinanceLink listingId={r.listingId} />}
    </div>
  );
}

function RequestForm({ listingId, nda }: { listingId: string; nda: Nda | null }) {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const [step, setStep] = useState<'project' | 'nda' | 'sent' | 'already'>('project');
  const [message, setMessage] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const lien = useRattachement();
  const partage = usePartageCedant();
  const send = useMutation({
    mutationFn: () => clientFetch<{ id: string; status: string }>(`/api/transfer/listings/${listingId}/access`, { body: { message, acceptNda: true, ndaVersion: nda?.version ?? '', ...(partage.version ? { shareConsentVersion: partage.version } : {}), ...lien.corps() } }),
    onSuccess: () => {
      lien.envoye();
      setStep('sent');
      void qc.invalidateQueries({ queryKey: ['my-requests'] });
      // Relue à la prochaine ouverture seulement : la confirmation reste affichée ici
      void qc.invalidateQueries({ queryKey: ['my-transfer-requests'], refetchType: 'none' });
    },
    onError: (e) => {
      lien.refuse(e);
      if (e instanceof ApiError && e.code === 'ALREADY_REQUESTED') return setStep('already');
      if (e instanceof ApiError && e.code === 'NDA_OUTDATED') {
        toast.danger(e.message);
        window.location.reload();
        return;
      }
      // Texte de l'accord changé depuis la lecture : relu, case décochée ; la demande n'est pas partie
      if (mustReread(e)) partage.reread();
      setErrors(fieldErrors(e));
      if (fieldErrors(e).message) setStep('project');
      toast.danger(errorMessage(e));
    },
  });

  if (step === 'sent' || step === 'already')
    return (
      <div className="flex flex-col items-start gap-3" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-brand-ink">{step === 'sent' ? tf('site.cession.demande_envoyee', 'Demande envoyée') : tf('site.cession.demande_deja_envoyee', 'Demande déjà envoyée')}</h2>
        <ol className="grid gap-2 text-sm text-subtle">
          <li className="flex gap-2"><span className="font-semibold text-ok">1.</span>{' ' + tf('site.cession.engagement_de_confidentialite_accepte', 'Engagement de confidentialité accepté')}{step === 'sent' && nda ? tf('site.cession.version_version', ' (version {version})', { version: nda.version }) : ''}</li>
          <li className="flex gap-2"><span className="font-semibold text-brand-ink">2.</span>{' ' + tf('site.cession.l_equipe_wisal_etudie_votre_profil_et', 'L’équipe Wisal étudie votre profil et vous rappelle')}</li>
          <li className="flex gap-2"><span className="font-semibold text-subtle-2">3.</span>{' ' + tf('site.cession.le_cedant_ouvre_son_dossier_vous_etes', 'Le cédant ouvre son dossier : vous êtes prévenu par notification')}</li>
        </ol>
        <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">{tf('site.cession.suivre_mes_demandes', 'Suivre mes demandes')}</Link>
      </div>
    );

  return (
    <>
      {step === 'nda' && (
      <div className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-lg font-bold text-brand-ink"><LockKey size={20} aria-hidden />{' ' + tf('site.cession.engagement_de_confidentialite', 'Engagement de confidentialité')}</h2>
        {nda ? (
          <div tabIndex={0} aria-label={tf('site.cession.texte_de_l_engagement_de_confidentialite', 'Texte de l’engagement de confidentialité')} className="max-h-72 overflow-y-auto whitespace-pre-line rounded-xl border border-line bg-page p-4 text-xs leading-relaxed text-ink">
            {nda.text}
          </div>
        ) : (
          <p role="alert" className="text-sm text-danger">{tf('site.cession.texte_indisponible_pour_le_moment', 'Texte indisponible pour le moment. Réessayez dans un instant.')}</p>
        )}
        <CaseAccord checked={accepted} onChange={setAccepted} isDisabled={!nda}>
            {tf('site.cession.j_ai_lu_et_j_accepte_l_engagement_de', 'J’ai lu et j’accepte l’engagement de confidentialité')}{nda ? tf('site.cession.version_version', ' (version {version})', { version: nda.version }) : ''}{tf('site.cession.mon_acceptation_est_enregistree_et_vaut', '. Mon acceptation est enregistrée et vaut signature.')}
        </CaseAccord>
        <CasePartage partage={partage} />
        <div className="flex gap-2">
          <Button variant="secondary" onPress={() => setStep('project')}>{tf('site.cession.retour', 'Retour')}</Button>
          <Button isPending={send.isPending} isDisabled={!accepted || !nda} onPress={() => send.mutate()} className="flex-1 bg-brand font-semibold text-white">
            {tf('site.cession.accepter_et_envoyer', 'Accepter et envoyer')}</Button>
        </div>
      </div>
      )}
      {/* Caché pendant l'engagement, jamais retiré : la saisie reste à garder si la session finit à cette étape */}
    <Form
      data-stats-form="acces-cession"
      saisie={{ nom: 'dossier', pour: listingId }}
      validationErrors={errors}
      className={step === 'nda' ? 'hidden' : 'flex flex-col gap-4'}
      onSubmit={(e) => {
        e.preventDefault();
        setStep('nda');
      }}
    >
      <h2 className="text-lg font-bold text-brand-ink">{tf('site.cession.demander_le_dossier', 'Demander le dossier')}</h2>
      <p className="text-sm text-subtle">{tf('site.cession.etape_1_sur_2_presentez_votre_projet_de', 'Étape 1 sur 2 — présentez votre projet de reprise : il est lu par l’équipe Wisal. Le cédant ne le voit que si vous l’acceptez à l’étape suivante.')}</p>
      <TextField name="message" value={message} onChange={setMessage} isRequired minLength={20} maxLength={3000}>
        <Label>{tf('site.cession.votre_projet', 'Votre projet')}</Label>
        <TextArea rows={5} placeholder={tf('site.cession.votre_parcours_votre_calendrier_votre', 'Votre parcours, votre calendrier, votre financement (apport, banque)…')} />
        <FieldError />
      </TextField>
      <RattacherProjet lien={lien} />
      <Button type="submit" className="h-12 w-full bg-brand font-semibold text-white">{tf('site.cession.continuer', 'Continuer')}</Button>
      <FinanceLink listingId={listingId} />
    </Form>
    </>
  );
}

/** « Financer cette reprise » : lead Finance prérempli pour l'équipe Wisal. */
function FinanceLink({ listingId }: { listingId: string }) {
  const { t: tf } = useDictionary();
  const [open, setOpen] = useState(false);
  if (open) return <FinanceForm listingId={listingId} />;
  return (
    <button type="button" onClick={() => setOpen(true)} className="self-start text-sm font-semibold text-brand-ink hover:underline">
      {tf('site.cession.besoin_d_un_financement_pour_cette', 'Besoin d’un financement pour cette reprise ?')}</button>
  );
}

function FinanceForm({ listingId }: { listingId: string }) {
  const { t: tf } = useDictionary();
  const [contribution, setContribution] = useState('');
  const accords = useAccords('finance');
  const lien = useRattachement();
  const send = useMutation({
    mutationFn: () => clientFetch<{ reference: string }>(`/api/transfer/listings/${listingId}/finance`, { body: { personalContribution: contribution ? Number(contribution.replace(/\D/g, '')) : undefined, ...accords.body(), ...lien.corps() } }),
    onSuccess: () => lien.envoye(),
    onError: (e) => lien.refuse(e) || accords.refused(e) || toast.danger(errorMessage(e)),
  });
  if (send.data) return <p className="text-sm text-ok" role="status">{tf('site.cession.demande_de_financement', 'Demande de financement') + ' '}{send.data.reference}{' ' + tf('site.cession.envoyee_l_equipe_wisal_vous_rappelle', 'envoyée : l’équipe Wisal vous rappelle.')}</p>;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line p-3">
      <TextField value={contribution} onChange={setContribution} inputMode="numeric">
        <Label>{tf('site.cession.apport_personnel_mad_facultatif', 'Apport personnel (MAD, facultatif)')}</Label>
        <Input placeholder={tf('site.cession.ex_300_000', 'Ex. 300 000')} />
      </TextField>
      <RattacherProjet lien={lien} />
      <AccordsFormulaire accords={accords} />
      <Button variant="outline" isPending={send.isPending} onPress={() => send.mutate()}>{tf('site.cession.etre_rappele_pour_le_financement', 'Être rappelé pour le financement')}</Button>
    </div>
  );
}
