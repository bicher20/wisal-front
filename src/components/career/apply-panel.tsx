'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Radio, RadioGroup, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { CheckCircle, FileText, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import type { CandidateProfile, CvMeta } from '@/lib/career/types';
import { Unavailable } from '@/components/unavailable';
import { loginHref, useMe } from '@/lib/session';
import { restoreApplyAnchor } from '@/lib/career/apply-anchor';
import { SKELETON_ATTR } from '@/lib/session-hint';
import { mb, useUploadLimits } from '@/lib/upload/limits';

/** Textes du panneau, modifiables dans l'admin (Libellés et listes > Formulaires et filtres). */
function useTexts() {
  const { t: tf } = useDictionary();
  const NO_CV_TEXT_START = tf('form.candidature.sans_cv_debut', 'Joignez votre CV. Astuce :');
  const NO_CV_LINK = tf('form.candidature.sans_cv_lien', 'ajoutez-le à votre profil');
  const NO_CV_TEXT_END = tf('form.candidature.sans_cv_fin', 'pour postuler ensuite en un clic.');
  return {
    GUEST_TEXT: tf('form.candidature.texte_visiteur', 'Connectez-vous ou créez un compte gratuit : votre candidature et votre CV sont envoyés en un clic, et vous suivez chaque étape.'),
    NO_CV_TEXT_START: `${NO_CV_TEXT_START} `,
    NO_CV_LINK,
    NO_CV_TEXT_END: ` ${NO_CV_TEXT_END}`,
    NO_CV_TEXT: `${NO_CV_TEXT_START} ${NO_CV_LINK} ${NO_CV_TEXT_END}`,
    PRIVACY_TEXT: tf('form.candidature.confidentialite', 'Vos coordonnées (email, téléphone) et votre CV ne sont transmis qu’au recruteur de cette offre.'),
  };
}
/** Formats acceptés par l'API : l'ancien Word (.doc) est refusé à la réception (A03-18). */
const ACCEPT = '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/**
 * Candidature en un écran (benchmark Indeed / Welcome to the Jungle) : lettre facultative, CV du profil ou fichier joint.
 * Les coordonnées viennent du compte : rien à ressaisir.
 */
export function ApplyPanel({ jobId, slug, statuses }: { jobId: string; slug: string; statuses: Record<string, string> }) {
  const tx = useTexts();
  const { t: tf } = useDictionary();
  const limits = useUploadLimits();
  const { data: me, isPending, refetch, unreadable } = useMe();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [source, setSource] = useState<'profile' | 'file'>('profile');
  const [file, setFile] = useState<File | null>(null);

  const mine = useQuery({ queryKey: ['career-my-application', jobId], enabled: !!me, queryFn: () => clientFetch<{ application: { id: string; status: string } | null }>(`/api/career/jobs/${jobId}/my-application`) });
  const profile = useQuery({ queryKey: ['career-profile'], enabled: !!me, queryFn: () => clientFetch<{ profile: CandidateProfile | null; cv: CvMeta }>('/api/career/profile') });
  const profileCv = profile.data?.cv ?? null;
  const useFile = source === 'file' || !profileCv;

  const apply = useMutation({
    mutationFn: () => {
      if (useFile) {
        const form = new FormData();
        form.set('cv', file!);
        if (coverLetter.trim()) form.set('coverLetter', coverLetter.trim());
        return clientFetch(`/api/career/jobs/${jobId}/apply`, { form });
      }
      return clientFetch(`/api/career/jobs/${jobId}/apply`, { body: coverLetter.trim() ? { coverLetter: coverLetter.trim() } : {} });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['career-my-application', jobId] });
      void qc.invalidateQueries({ queryKey: ['career-applications'] });
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tf('form.candidature.envoi_impossible_reessayez', 'Envoi impossible. Réessayez.')),
  });

  // Ouverture directe sur #postuler : défilement une fois le panneau à sa hauteur finale (session, profil et candidature lus)
  const settled = !isPending && (!me || ((!mine.isPending && !profile.isPending) || apply.isSuccess));
  useEffect(() => {
    if (settled) restoreApplyAnchor();
  }, [settled]);

  /*
   * Session en cours de lecture (et rendu serveur) : deux squelettes, un seul visible. Par défaut celui du visiteur
   * (même structure et même hauteur que le panneau « non connecté » : CLS mobile 0,246 → 0) ; si le navigateur sait
   * qu'une session est ouverte (indice posé par useMe, lu par SessionHintScript avant l'affichage), celui du formulaire.
   */
  if (isPending)
    return (
      <>
        <div className="flex flex-col gap-3" aria-busy {...{ [SKELETON_ATTR]: 'guest' }}>
          <h2 className="text-lg font-bold text-brand-ink">{tf('form.candidature.postuler_a_cette_offre', 'Postuler à cette offre')}</h2>
          <p className="animate-pulse select-none rounded-md bg-page text-sm text-transparent" aria-hidden>
            {/* texte invisible (visibility: hidden) : réserve la hauteur sans être lu ni mesuré comme texte peu contrasté */}
            <span className="invisible">{tx.GUEST_TEXT}</span>
          </p>
          <div className="h-12 animate-pulse rounded-xl bg-page" />
          <div className="h-12 animate-pulse rounded-xl bg-page" />
        </div>
        <div className="hidden" aria-busy {...{ [SKELETON_ATTR]: 'user' }}>
          <FormSizer pulse />
        </div>
      </>
    );

  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  if (!me)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-brand-ink">{tf('form.candidature.postuler_a_cette_offre', 'Postuler à cette offre')}</h2>
        <p className="text-sm text-subtle">{tx.GUEST_TEXT}</p>
        <Link href={loginHref(`/career/${slug}`)} className="flex h-12 items-center justify-center rounded-full bg-brand font-semibold text-white hover:bg-brand-hover">
          {tf('form.candidature.se_connecter_pour_postuler', 'Se connecter pour postuler')}</Link>
        <Link href={`/inscription?suite=${encodeURIComponent(`/career/${slug}`)}`} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
          {tf('form.candidature.creer_un_compte_candidat', 'Créer un compte candidat')}</Link>
      </div>
    );

  // Candidature et profil en cours de lecture : squelette du formulaire (même hauteur que le cadre ci-dessous)
  if ((mine.isPending || profile.isPending) && !apply.isSuccess)
    return (
      <ConnectedFrame>
        <div aria-busy>
          <FormSizer pulse />
        </div>
      </ConnectedFrame>
    );

  const existing = mine.data?.application;
  if (existing || apply.isSuccess)
    return (
      <ConnectedFrame>
        <div className="flex flex-col items-start gap-3" role="status">
          <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
          <h2 className="text-lg font-bold text-brand-ink">{apply.isSuccess ? tf('form.candidature.candidature_envoyee', 'Candidature envoyée') : tf('form.candidature.vous_avez_postule', 'Vous avez postulé')}</h2>
          {existing && <p className="text-sm text-subtle">{tf('form.candidature.statut', 'Statut :')}{' '}<strong className="text-ink">{statuses[existing.status] ?? existing.status}</strong></p>}
          <p className="text-sm text-subtle">{tf('form.candidature.vous_etes_prevenu_par_email_a_chaque', 'Vous êtes prévenu par email à chaque étape importante.')}</p>
          <Link href="/espace/career/candidatures" className="text-sm font-semibold text-brand-ink hover:underline">{tf('form.candidature.suivre_mes_candidatures', 'Suivre mes candidatures')}</Link>
        </div>
      </ConnectedFrame>
    );

  const tooBig = file && file.size > mb(limits.cvMb);
  const canSend = !apply.isPending && (!useFile || (file && !tooBig));

  return (
    <ConnectedFrame>
      <Form
        saisie={{ nom: 'candidature', pour: jobId }}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) apply.mutate();
        }}
      >
        <h2 className="text-lg font-bold text-brand-ink">{tf('form.candidature.postuler_a_cette_offre', 'Postuler à cette offre')}</h2>
        {profileCv ? (
          <RadioGroup value={source} onChange={(v) => setSource(v as 'profile' | 'file')} name="cvSource">
            <Label>{tf('form.candidature.cv_envoye', 'CV envoyé')}</Label>
            <Radio value="profile">
              <Radio.Content>
                <Radio.Control>
                  <Radio.Indicator />
                </Radio.Control>
                <span className="inline-flex items-center gap-1 text-sm">
                  <FileText size={16} aria-hidden /> {profileCv.filename}
                </span>
              </Radio.Content>
            </Radio>
            <Radio value="file">
              <Radio.Content>
                <Radio.Control>
                  <Radio.Indicator />
                </Radio.Control>
                <span className="text-sm">{tf('form.candidature.joindre_un_autre_fichier', 'Joindre un autre fichier')}</span>
              </Radio.Content>
            </Radio>
          </RadioGroup>
        ) : (
          <p className="text-sm text-subtle">
            {tx.NO_CV_TEXT_START}<Link href="/espace/career/profil" className="font-semibold text-brand-ink hover:underline">{tx.NO_CV_LINK}</Link>{tx.NO_CV_TEXT_END}
          </p>
        )}
        {useFile && (
          <div>
            <input ref={fileRef} id="cv-file" type="file" accept={ACCEPT} className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <label htmlFor="cv-file" className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line-strong bg-page px-4 py-3 text-sm hover:border-brand">
              <UploadSimple size={20} className="shrink-0 text-brand" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ink">{file ? file.name : tf('form.candidature.choisir_mon_cv', 'Choisir mon CV')}</span>
                <span className="text-xs text-subtle">{tf('form.candidature.pdf_ou_word_docx_max_mo', 'PDF ou Word (.docx), {max} Mo maximum', { max: limits.cvMb })}</span>
              </span>
            </label>
            {tooBig && <p role="alert" className="mt-1 text-sm text-danger">{tf('form.candidature.fichier_trop_lourd_max_mo', 'Fichier trop lourd ({max} Mo maximum).', { max: limits.cvMb })}</p>}
          </div>
        )}
        <TextField value={coverLetter} onChange={setCoverLetter} maxLength={4000} className="w-full">
          <Label>{tf('form.candidature.message_au_recruteur_facultatif', 'Message au recruteur (facultatif)')}</Label>
          <TextArea rows={4} placeholder={tf('form.candidature.vos_disponibilites_votre_motivation', 'Vos disponibilités, votre motivation…')} className="w-full" />
        </TextField>
        <Button type="submit" isPending={apply.isPending} isDisabled={!canSend} className="h-12 w-full bg-brand font-semibold text-white">
          {tf('form.candidature.envoyer_ma_candidature', 'Envoyer ma candidature')}</Button>
        <p className="text-xs text-subtle-2">{tx.PRIVACY_TEXT}</p>
      </Form>
    </ConnectedFrame>
  );
}

/**
 * Cadre des états connectés (squelette, formulaire avec ou sans CV de profil, candidature déjà envoyée) : une copie
 * invisible du formulaire le plus haut occupe la même cellule de grille, donc la hauteur du panneau ne change pas
 * d'un état à l'autre (#33, CLS connecté < 0,05). Le contenu réel peut dépasser (message d'erreur) sans être coupé.
 */
function ConnectedFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid">
      <div className="invisible col-start-1 row-start-1" aria-hidden inert>
        <FormSizer />
      </div>
      <div className="col-start-1 row-start-1 min-w-0">{children}</div>
    </div>
  );
}

/**
 * Gabarit du formulaire connecté sans CV de profil (sa variante la plus haute) : mêmes textes, mêmes blocs, mêmes
 * composants que le vrai formulaire, sans interaction. `pulse` : version squelette visible (textes masqués).
 */
function FormSizer({ pulse = false }: { pulse?: boolean }) {
  const tx = useTexts();
  const { t: tf } = useDictionary();
  const limits = useUploadLimits();
  const hide = pulse ? 'animate-pulse select-none rounded-md bg-page text-transparent' : '';
  const inv = pulse ? 'invisible' : undefined;
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <h2 className="text-lg font-bold text-brand-ink">{tf('form.candidature.postuler_a_cette_offre', 'Postuler à cette offre')}</h2>
      <p className={`text-sm text-subtle ${hide}`}><span className={inv}>{tx.NO_CV_TEXT}</span></p>
      <div className={`flex items-center gap-3 rounded-xl border border-dashed border-line-strong bg-page px-4 py-3 text-sm ${pulse ? 'animate-pulse border-transparent text-transparent' : ''}`}>
        <span className="size-5 shrink-0" />
        <span className={`min-w-0 ${inv ?? ''}`}>
          <span className="block truncate font-semibold">{tf('form.candidature.choisir_mon_cv', 'Choisir mon CV')}</span>
          <span className="text-xs">{tf('form.candidature.pdf_ou_word_docx_max_mo', 'PDF ou Word (.docx), {max} Mo maximum', { max: limits.cvMb })}</span>
        </span>
      </div>
      <TextField isReadOnly className={`w-full ${pulse ? 'animate-pulse [&_*]:!border-transparent [&_*]:!bg-page [&_*]:!text-transparent [&_label]:invisible' : ''}`}>
        <Label>{tf('form.candidature.message_au_recruteur_facultatif', 'Message au recruteur (facultatif)')}</Label>
        <TextArea rows={4} tabIndex={-1} className="w-full" />
      </TextField>
      <div className={`h-12 w-full rounded-xl ${pulse ? 'animate-pulse bg-page' : ''}`} />
      <p className={`text-xs ${hide}`}><span className={inv}>{tx.PRIVACY_TEXT}</span></p>
    </div>
  );
}
