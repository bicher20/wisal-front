'use client';

import { useEffect } from 'react';
import { ErrorView } from '@/components/error-view';
import { useDictionary } from '@/lib/content/use-dictionary';

/**
 * Erreur inattendue d'une page (API en panne ou trop lente, limite de requêtes…) — parcours-07 : page française,
 * avec l'en-tête et le pied du site, au lieu de la page anglaise vide de Next.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const { t: tf } = useDictionary();
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && 'digest' in error ? String((error as { digest?: string }).digest ?? '') || undefined : undefined;
  return (
    <ErrorView
      digest={digest}
      onRetry={retry}
      texts={{
        title: tf('site.commun.erreur_meta_titre', 'Page momentanément indisponible | Wisal.ma'),
        eyebrow: tf('site.commun.erreur_surtitre', 'Erreur'),
        heading: tf('site.commun.erreur_titre', 'Cette page n’a pas pu s’afficher'),
        text: tf('site.commun.erreur_texte', 'Un incident momentané nous empêche d’afficher cette page. Réessayez dans quelques instants ; si le problème continue, écrivez à l’équipe Wisal.'),
        retry: tf('site.commun.reessayer', 'Réessayer'),
        home: tf('site.commun.retour_a_l_accueil', 'Retour à l’accueil'),
        reference: tf('site.commun.erreur_reference', 'Référence de l’incident : {ref}'),
      }}
    />
  );
}
