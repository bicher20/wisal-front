'use client';

import { Button } from '@heroui/react';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Fragment, useEffect, useState } from 'react';
import { clientFetch } from '@/lib/api';
import { errorMessage, safeNext } from '@/lib/auth';
import { useDictionary } from '@/lib/content/use-dictionary';
import { Unavailable } from '@/components/unavailable';
import { loginHref, requestLogout, useMe } from '@/lib/session';

/** Adresse de l'écran d'acceptation, avec retour vers la page demandée. */
export function termsHref(next: string) {
  return `/conditions/accepter?suite=${encodeURIComponent(next)}`;
}

/**
 * Écran simple (benchmark : mise à jour des conditions chez Airbnb, LinkedIn, Doctolib — une mention, les liens vers
 * les textes, un bouton) : la date et la version acceptées sont enregistrées par l'API, comme à l'inscription.
 */
export function TermsAcceptance() {
  const { t } = useDictionary();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('suite'));
  const qc = useQueryClient();
  const { data: me, isPending, refetch, unreadable } = useMe();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isPending || unreadable) return;
    if (!me) router.replace(loginHref(termsHref(next)));
    else if (!me.termsRequired) router.replace(next);
  }, [isPending, unreadable, me, next, router]);

  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  if (isPending || !me || !me.termsRequired) return <div className="h-48 animate-pulse rounded-[var(--radius)] bg-card" aria-busy />;

  const links: Record<string, React.ReactNode> = {
    conditions: <Link key="c" href="/conditions" target="_blank" className="font-semibold text-ink underline">{t('inscription.lien_conditions', 'conditions générales')}</Link>,
    confidentialite: <Link key="p" href="/confidentialite" target="_blank" className="font-semibold text-ink underline">{t('inscription.lien_confidentialite', 'politique de confidentialité')}</Link>,
  };
  const intro = me.termsAcceptedAt
    ? t('cgu.intro_maj', 'Nos {conditions} et notre {confidentialite} ont été mises à jour. Pour continuer à utiliser votre compte, merci de les accepter.')
    : t('cgu.intro_premiere', 'Votre compte Wisal a été créé par notre équipe. Avant de l’utiliser, prenez connaissance des {conditions} et de la {confidentialite}.');

  const accept = async () => {
    setPending(true);
    setError(null);
    try {
      await clientFetch('/api/auth/accept-terms', { method: 'POST' });
      await qc.invalidateQueries({ queryKey: ['me'] });
      router.replace(next);
    } catch (e) {
      setError(errorMessage(e));
      setPending(false);
    }
  };

  return (
    <div className="grid gap-5" data-testid="terms-acceptance">
      <p className="leading-relaxed text-ink">
        {intro.split(/(\{conditions\}|\{confidentialite\})/).map((part, i) => {
          const m = /^\{(\w+)\}$/.exec(part);
          return m && links[m[1]!] ? links[m[1]!] : <Fragment key={i}>{part}</Fragment>;
        })}
      </p>
      <p className="text-sm text-subtle">{t('cgu.mention', 'En cliquant sur « Accepter et continuer », vous acceptez ces textes. La date et la version acceptées sont enregistrées.')}</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button className="h-12 w-full bg-brand font-semibold text-white" isPending={pending} onPress={accept}>
        {t('cgu.bouton', 'Accepter et continuer')}
      </Button>
      <button type="button" onClick={() => void requestLogout()} className="justify-self-center text-sm font-semibold text-subtle hover:text-ink hover:underline">
        {t('cgu.deconnexion', 'Se déconnecter')}
      </button>
    </div>
  );
}
