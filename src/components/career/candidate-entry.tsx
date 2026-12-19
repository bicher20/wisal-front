'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import Link from 'next/link';
import { useMe } from '@/lib/session';

/**
 * Entrée du parcours candidat : visiteur → inscription avec le bon profil présélectionné ;
 * connecté → directement son profil candidat.
 */
export function CandidateEntry(props: { profile: 'candidate' | 'student'; icon: React.ReactNode; title: string; text: string; browseHref: string; browseLabel: string }) {
  const { t: tf } = useDictionary();
  const { data: me, isPending } = useMe();
  const signup = `/inscription?profil=${props.profile}&suite=${encodeURIComponent('/espace/career/profil')}`;
  return (
    <div className="flex flex-col rounded-[var(--radius)] border border-line bg-card p-6 shadow-card">
      {props.icon}
      <h2 className="mt-3 text-xl font-bold text-ink">{props.title}</h2>
      <p className="mt-1 flex-1 text-sm text-subtle">{props.text}</p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        {isPending ? (
          <span className="h-11 flex-1 animate-pulse rounded-xl bg-page" aria-hidden />
        ) : (
          <Link href={me ? '/espace/career/profil' : signup} className="flex h-11 flex-1 items-center justify-center rounded-xl bg-brand px-4 font-semibold text-white hover:bg-brand-ink">
            {me ? tf('site.emploi.completer_mon_profil', 'Compléter mon profil') : props.profile === 'student' ? tf('site.emploi.creer_mon_profil_etudiant', 'Créer mon profil étudiant') : tf('site.emploi.creer_mon_profil_candidat', 'Créer mon profil candidat')}
          </Link>
        )}
        <Link href={props.browseHref} className="flex h-11 flex-1 items-center justify-center rounded-xl border border-line px-4 font-semibold text-ink hover:bg-page">
          {props.browseLabel}
        </Link>
      </div>
      {!me && !isPending && (
        <p className="mt-3 text-xs text-subtle-2">
          {tf('site.emploi.deja_inscrit', 'Déjà inscrit ?') + ' '}<Link href={`/connexion?suite=${encodeURIComponent('/espace/career')}`} className="font-semibold text-brand-ink hover:underline">{tf('site.emploi.se_connecter', 'Se connecter')}</Link>
        </p>
      )}
    </div>
  );
}
