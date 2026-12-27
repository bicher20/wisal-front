'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Unavailable } from '@/components/unavailable';
import { useProjets } from '@/lib/cabinet/api';
import { lireBrouillons } from '@/lib/cabinet/brouillon';
import { CREATION, destination } from '@/lib/cabinet/entree';
import { useDictionary } from '@/lib/content/use-dictionary';

/**
 * /mon-projet, ouvert par une personne connectée : son projet en cours, la création si elle n'en a pas, sinon la liste. Un brouillon commencé
 * sans compte dans cet onglet n'est ni perdu ni enregistré d'office : elle choisit, son projet existant sous les yeux.
 */
export function AiguillageProjet() {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const q = useProjets();
  // Liste en cours de relecture (projet créé à l'instant) : on attend la vraie
  const vers = q.data && !q.isFetching ? destination(q.data.items) : null;
  // Type ou fiche demandés par l'adresse : c'est bien une création
  const { search } = window.location;
  const demandee = /[?&](type|ajouter)=/.test(search);
  const brouillon = lireBrouillons(null).length > 0;
  const choix = !!vers && vers !== CREATION && !demandee && brouillon;
  const suite = demandee || vers === CREATION ? `${CREATION}${search}` : vers;
  useEffect(() => {
    if (vers && suite && !choix) router.replace(suite);
  }, [vers, suite, choix, router]);
  if (q.isError && !q.data) return <Unavailable onRetry={() => void q.refetch()} />;
  if (!choix) return <div className="h-96 animate-pulse rounded-[1.75rem] bg-page" aria-busy />;
  return (
    <section aria-labelledby="deux-projets" className="max-w-2xl rounded-[1.75rem] bg-card p-5 shadow-raised sm:p-8">
      <h2 id="deux-projets" className="text-2xl font-bold text-brand-ink">{tf('projet.aiguillage.titre', 'Vous avez déjà un projet')}</h2>
      <p className="mt-1.5 text-subtle">{tf('projet.aiguillage.texte', 'Un autre projet a été commencé sans compte dans cet onglet. Il est gardé : ouvrez le vôtre, ou reprenez celui-ci.')}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={vers} className="inline-flex min-h-12 items-center rounded-full bg-brand px-7 font-semibold text-white hover:bg-brand-hover">{tf('projet.aiguillage.ouvrir', 'Ouvrir mon projet')}</Link>
        <Link href={CREATION} className="inline-flex min-h-12 items-center rounded-full border-[1.5px] border-line-strong bg-card px-6 font-semibold text-brand-ink hover:border-brand">{tf('projet.aiguillage.reprendre', 'Reprendre le projet commencé')}</Link>
      </div>
    </section>
  );
}
