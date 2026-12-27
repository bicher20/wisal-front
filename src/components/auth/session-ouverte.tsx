'use client';

import { Button } from '@heroui/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { homeFor } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';
import { requestLogout, sessionHinted, useHydrated, useMe } from '@/lib/session';
import { termsHref } from './terms-acceptance';

/** « Changer de compte » : la page de connexion, sans repartir aussitôt vers l'espace. */
export const SWITCH_ACCOUNT = '/connexion?changer=1';

/**
 * Connexion et inscription avec une session déjà ouverte : la personne va où elle voulait aller (`suite`), sinon dans son espace. Elle
 * choisit d'abord si elle a demandé à changer de compte, ou si le lien suivi vise une autre adresse e-mail que la sienne.
 * Une fois le formulaire montré, il reste : la connexion en cours (code, conditions, invitation) mène elle-même à la suite.
 */
export function SessionOuverte({ children }: { children: React.ReactNode }) {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const params = useSearchParams();
  const hydrated = useHydrated();
  const { data: me, isPending } = useMe();
  const [visitor, setVisitor] = useState(false);
  if (!visitor && !isPending && !me) setVisitor(true);

  const suite = params.get('suite');
  const email = params.get('email')?.trim().toLowerCase();
  const asks = params.has('changer') || (!!email && !!me && email !== me.email.toLowerCase());
  const home = homeFor(me?.accountType, suite);
  const target = me?.termsRequired ? termsHref(home) : home;
  const leaves = !visitor && !!me && !asks;
  useEffect(() => {
    if (leaves) router.replace(target);
  }, [leaves, router, target]);

  if (visitor || (!me && !(hydrated && isPending && sessionHinted()))) return children;
  if (!me || !asks) return <div aria-busy className="h-80 animate-pulse rounded-[var(--radius)] bg-page" />;

  const change = () => {
    const keep = new URLSearchParams(params.toString());
    keep.delete('changer');
    const query = keep.toString();
    void requestLogout(false, `/connexion${query ? `?${query}` : ''}`);
  };
  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink">{tf('site.compte.deja_connecte', 'Vous êtes déjà connecté avec {email}.', { email: me.email })}</p>
      <Button className="h-12 w-full bg-brand font-semibold text-white" onPress={() => router.replace(target)}>{tf('site.compte.continuer_avec_ce_compte', 'Continuer avec ce compte')}</Button>
      <Button variant="outline" className="h-12 w-full bg-card font-semibold" onPress={change}>{tf('site.commun.changer_de_compte', 'Changer de compte')}</Button>
      <p className="text-sm text-subtle">{tf('site.compte.changer_aide', 'Changer de compte vous déconnecte de cet appareil.')}</p>
    </div>
  );
}
