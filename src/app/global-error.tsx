'use client';

import { useEffect } from 'react';
import { ErrorView } from '@/components/error-view';
import { ct } from '@/lib/content/current';
import './globals.css';

/**
 * Erreur de la mise en page racine elle-même (en-tête, menus) : document complet, en français (parcours-07).
 * Pas de fournisseur de données ici : textes du dictionnaire courant (déjà reçu) ou textes du code.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && 'digest' in error ? String((error as { digest?: string }).digest ?? '') || undefined : undefined;
  return (
    <html lang="fr">
      <body className="min-h-dvh bg-page">
        <main id="contenu">
          <ErrorView
            digest={digest}
            onRetry={retry}
            texts={{
              title: ct('site.commun.erreur_meta_titre', 'Page momentanément indisponible | Wisal.ma'),
              eyebrow: ct('site.commun.erreur_surtitre', 'Erreur'),
              heading: ct('site.commun.erreur_titre', 'Cette page n’a pas pu s’afficher'),
              text: ct('site.commun.erreur_texte', 'Un incident momentané nous empêche d’afficher cette page. Réessayez dans quelques instants ; si le problème continue, écrivez à l’équipe Wisal.'),
              retry: ct('site.commun.reessayer', 'Réessayer'),
              home: ct('site.commun.retour_a_l_accueil', 'Retour à l’accueil'),
              reference: ct('site.commun.erreur_reference', 'Référence de l’incident : {ref}'),
            }}
          />
        </main>
      </body>
    </html>
  );
}
