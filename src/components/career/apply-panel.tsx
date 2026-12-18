'use client';

import { Button, Label, Radio, RadioGroup, TextArea, TextField, toast } from '@heroui/react';
import { CheckCircle, FileText, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import type { CandidateProfile, CvMeta } from '@/lib/career/types';
import { loginHref, useMe } from '@/lib/session';
import { restoreApplyAnchor } from '@/lib/career/apply-anchor';
import { SKELETON_ATTR } from '@/lib/session-hint';

const MAX_BYTES = 25 * 1024 * 1024;
const GUEST_TEXT = 'Connectez-vous ou créez un compte gratuit : votre candidature et votre CV sont envoyés en un clic, et vous suivez chaque étape.';
const NO_CV_TEXT_START = 'Joignez votre CV. Astuce : ';
const NO_CV_LINK = 'ajoutez-le à votre profil';
const NO_CV_TEXT_END = ' pour postuler ensuite en un clic.';
const NO_CV_TEXT = NO_CV_TEXT_START + NO_CV_LINK + NO_CV_TEXT_END;
const PRIVACY_TEXT = 'Vos coordonnées (email, téléphone) et votre CV ne sont transmis qu’au recruteur de cette offre.';
const ACCEPT = '.pdf,.doc,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/**
 * Candidature en un écran (benchmark Indeed / Welcome to the Jungle) : lettre facultative, CV du profil ou fichier joint.
 * Les coordonnées viennent du compte : rien à ressaisir.
 */
export function ApplyPanel({ jobId, slug, statuses }: { jobId: string; slug: string; statuses: Record<string, string> }) {
  const { data: me, isPending } = useMe();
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
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Envoi impossible. Réessayez.'),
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
          <h2 className="text-lg font-bold text-ink">Postuler à cette offre</h2>
          <p className="animate-pulse select-none rounded-md bg-page text-sm text-transparent" aria-hidden>{GUEST_TEXT}</p>
          <div className="h-12 animate-pulse rounded-xl bg-page" />
          <div className="h-12 animate-pulse rounded-xl bg-page" />
        </div>
        <div className="hidden" aria-busy {...{ [SKELETON_ATTR]: 'user' }}>
          <FormSizer pulse />
        </div>
      </>
    );

  if (!me)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-ink">Postuler à cette offre</h2>
        <p className="text-sm text-subtle">{GUEST_TEXT}</p>
        <Link href={loginHref(`/career/${slug}`)} className="flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white hover:bg-brand-ink">
          Se connecter pour postuler
        </Link>
        <Link href={`/inscription?suite=${encodeURIComponent(`/career/${slug}`)}`} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
          Créer un compte candidat
        </Link>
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
          <h2 className="text-lg font-bold text-ink">{apply.isSuccess ? 'Candidature envoyée' : 'Vous avez postulé'}</h2>
          {existing && <p className="text-sm text-subtle">Statut : <strong className="text-ink">{statuses[existing.status] ?? existing.status}</strong></p>}
          <p className="text-sm text-subtle">Vous êtes prévenu par email à chaque étape importante.</p>
          <Link href="/espace/career/candidatures" className="text-sm font-semibold text-brand-ink hover:underline">Suivre mes candidatures</Link>
        </div>
      </ConnectedFrame>
    );

  const tooBig = file && file.size > MAX_BYTES;
  const canSend = !apply.isPending && (!useFile || (file && !tooBig));

  return (
    <ConnectedFrame>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) apply.mutate();
        }}
      >
        <h2 className="text-lg font-bold text-ink">Postuler à cette offre</h2>
        {profileCv ? (
          <RadioGroup value={source} onChange={(v) => setSource(v as 'profile' | 'file')} name="cvSource">
            <Label>CV envoyé</Label>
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
                <span className="text-sm">Joindre un autre fichier</span>
              </Radio.Content>
            </Radio>
          </RadioGroup>
        ) : (
          <p className="text-sm text-subtle">
            {NO_CV_TEXT_START}<Link href="/espace/career/profil" className="font-semibold text-brand-ink hover:underline">{NO_CV_LINK}</Link>{NO_CV_TEXT_END}
          </p>
        )}
        {useFile && (
          <div>
            <input ref={fileRef} id="cv-file" type="file" accept={ACCEPT} className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <label htmlFor="cv-file" className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line-strong bg-page px-4 py-3 text-sm hover:border-brand">
              <UploadSimple size={20} className="shrink-0 text-brand" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ink">{file ? file.name : 'Choisir mon CV'}</span>
                <span className="text-xs text-subtle">PDF ou Word, 25 Mo maximum</span>
              </span>
            </label>
            {tooBig && <p role="alert" className="mt-1 text-sm text-danger">Fichier trop lourd (25 Mo maximum).</p>}
          </div>
        )}
        <TextField value={coverLetter} onChange={setCoverLetter} maxLength={4000} className="w-full">
          <Label>Message au recruteur (facultatif)</Label>
          <TextArea rows={4} placeholder="Vos disponibilités, votre motivation…" className="w-full" />
        </TextField>
        <Button type="submit" isPending={apply.isPending} isDisabled={!canSend} className="h-12 w-full bg-brand font-semibold text-white">
          Envoyer ma candidature
        </Button>
        <p className="text-xs text-subtle-2">{PRIVACY_TEXT}</p>
      </form>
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
  const hide = pulse ? 'animate-pulse select-none rounded-md bg-page text-transparent' : '';
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <h2 className="text-lg font-bold text-ink">Postuler à cette offre</h2>
      <p className={`text-sm text-subtle ${hide}`}>{NO_CV_TEXT}</p>
      <div className={`flex items-center gap-3 rounded-xl border border-dashed border-line-strong bg-page px-4 py-3 text-sm ${pulse ? 'animate-pulse border-transparent text-transparent' : ''}`}>
        <span className="size-5 shrink-0" />
        <span className="min-w-0">
          <span className="block truncate font-semibold">Choisir mon CV</span>
          <span className="text-xs">PDF ou Word, 25 Mo maximum</span>
        </span>
      </div>
      <TextField isReadOnly className={`w-full ${pulse ? 'animate-pulse [&_*]:!border-transparent [&_*]:!bg-page [&_*]:!text-transparent' : ''}`}>
        <Label>Message au recruteur (facultatif)</Label>
        <TextArea rows={4} tabIndex={-1} className="w-full" />
      </TextField>
      <div className={`h-12 w-full rounded-xl ${pulse ? 'animate-pulse bg-page' : ''}`} />
      <p className={`text-xs ${hide}`}>{PRIVACY_TEXT}</p>
    </div>
  );
}
