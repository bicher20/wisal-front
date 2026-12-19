'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { useEffect, useRef, useState } from 'react';
import { env } from '@/lib/env';

type GoogleId = {
  accounts: {
    id: {
      initialize: (o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: 'popup'; context?: string; use_fedcm_for_button?: boolean }) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
};

let loading: Promise<void> | null = null;
function loadGis(): Promise<void> {
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error('Google indisponible'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Bouton officiel « Continuer avec Google » (Google Identity Services).
 * Google renvoie un jeton d'identité signé, vérifié par l'API : aucun secret côté site.
 * Masqué tant que l'identifiant client n'est pas configuré.
 */
export function GoogleButton({ onCredential, text = 'continue_with' }: { onCredential: (credential: string) => void; text?: 'continue_with' | 'signup_with' | 'signin_with' }) {
  const { t: tf } = useDictionary();
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  // Rien n'est affiché tant que le bouton Google n'est pas réellement rendu (script bloqué, hors ligne…)
  const [ready, setReady] = useState(false);
  useEffect(() => {
    cb.current = onCredential;
  }, [onCredential]);
  useEffect(() => {
    const clientId = env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || !ref.current) return;
    let cancelled = false;
    loadGis()
      .then(() => {
        const g = (window as unknown as { google?: GoogleId }).google;
        if (cancelled || !g || !ref.current) return;
        g.accounts.id.initialize({ client_id: clientId, callback: (r) => cb.current(r.credential), ux_mode: 'popup', context: 'signin', use_fedcm_for_button: true });
        g.accounts.id.renderButton(ref.current, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text, logo_alignment: 'center', locale: 'fr', width: Math.min(ref.current.parentElement?.offsetWidth || 400, 400) });
        setReady(true);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [text]);
  if (!env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) return null;
  return (
    <>
      <div ref={ref} className={ready ? 'flex min-h-11 w-full justify-center' : 'h-0 overflow-hidden'} />
      <div className={ready ? 'my-6 flex items-center gap-3 text-xs text-subtle-2' : 'hidden'}>
        <span className="h-px flex-1 bg-line" />{' ' + tf('site.compte.ou_avec_votre_email', 'ou avec votre email') + ' '}<span className="h-px flex-1 bg-line" />
      </div>
    </>
  );
}
