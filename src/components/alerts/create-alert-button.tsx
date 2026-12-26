'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { BellRinging, Check } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { useSendKey } from '@/lib/send-key';
import { loginHref, useMe } from '@/lib/session';

type Props = { rubric: 'immo' | 'transfer' | 'career'; filters: Record<string, string>; name: string; className?: string };

/**
 * « Créer une alerte » depuis une liste vide ou peu fournie (Leboncoin, Indeed, Welcome to the Jungle) :
 * l'alerte reprend les filtres affichés et prévient par email des nouvelles annonces.
 * Visiteur : connexion puis retour sur la page avec `?alerte=1`, qui crée l'alerte sans second clic.
 */
export function CreateAlertButton({ rubric, filters, name, className }: Props) {
  const { t: tf } = useDictionary();
  const me = useMe();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [state, setState] = useState<'idle' | 'pending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const auto = useRef(false);
  const sendKey = useSendKey();

  const create = async () => {
    setState('pending');
    setMessage(null);
    try {
      const clean = Object.fromEntries(Object.entries(filters).filter(([k, v]) => v && !['page', 'sort', 'alerte'].includes(k)));
      const body = { rubric, name, filters: clean, frequency: 'daily' };
      await clientFetch('/api/alerts', { body, key: sendKey.keyFor(body) });
      sendKey.forget();
      setState('done');
    } catch (e) {
      setState('error');
      setMessage(e instanceof ApiError ? e.message : tf('site.commun.alerte_non_creee_reessayez', 'Alerte non créée. Réessayez.'));
    }
  };

  useEffect(() => {
    if (auto.current || sp.get('alerte') !== '1' || !me.data) return;
    auto.current = true;
    // `alerte` quitte l'adresse avant l'envoi : recharger la page ou y revenir ne recrée pas l'alerte (A05-5).
    // API History du navigateur, suivie par Next : l'adresse change sans relire la page, le message reste affiché.
    const rest = new URLSearchParams(sp.toString());
    rest.delete('alerte');
    window.history.replaceState(null, '', rest.size ? `${pathname}?${rest.toString()}` : pathname);
    void create();
    // Création unique au retour de la connexion
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.data, sp]);

  const base = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold ${className ?? ''}`;
  if (state === 'done')
    return (
      <p role="status" className={`${base} bg-ok-soft text-ok`} data-testid="alert-created">
        <Check size={18} aria-hidden />{' ' + tf('site.commun.alerte_creee_vous_recevrez_un_email_a', 'Alerte créée : vous recevrez un email à chaque nouvelle annonce.')}</p>
    );
  if (!me.isPending && !me.data) {
    const back = new URLSearchParams(sp.toString());
    back.set('alerte', '1');
    return (
      <Link href={loginHref(`${pathname}?${back.toString()}`)} className={`${base} bg-brand text-white hover:bg-brand-hover`} data-testid="create-alert">
        <BellRinging size={18} aria-hidden />{' ' + tf('site.commun.creer_une_alerte', 'Créer une alerte')}</Link>
    );
  }
  return (
    <span className="inline-flex flex-col items-center gap-1">
      <button type="button" onClick={() => void create()} disabled={state === 'pending' || me.isPending} className={`${base} bg-brand text-white hover:bg-brand-hover disabled:opacity-60`} data-testid="create-alert">
        <BellRinging size={18} aria-hidden />{' ' + tf('site.commun.creer_une_alerte', 'Créer une alerte')}</button>
      {message && <span role="alert" className="text-sm text-danger">{message}</span>}
    </span>
  );
}
