'use client';

import { Toast } from '@heroui/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { LogoutQuestion } from '@/components/account/logout-question';
import { accountOf, registerClient } from '@/lib/account-data';
import { ApiError } from '@/lib/api';
import { leaveInvitation } from '@/lib/invitation';
import { keepInput } from '@/lib/kept-input';
import { createQueryClient } from '@/lib/query-client';
import { followOtherTabs, forgetSession, useMe } from '@/lib/session';
import { onSessionEnded } from '@/lib/session-refresh';

/** Une seule nouvelle tentative, et aucune pour un refus métier (4xx : droits, introuvable) : message affiché tout de suite. */
const noRetryOn4xx = (failures: number, e: unknown) => failures < 1 && !(e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429);

/**
 * Repart d'écrans neufs quand un compte quitte l'onglet (session finie ou autre compte) : ce qu'il avait saisi ou déplié ne
 * reste pas pour le suivant. Un visiteur qui se connecte garde sa saisie ; un compte pas encore lu ou en panne ne change rien.
 */
function ByAccount({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const id = me === undefined ? undefined : (me?.id ?? null);
  const [seen, setSeen] = useState<{ id: string | null; left: number }>({ id: null, left: 0 });
  if (id !== undefined && id !== seen.id) setSeen({ id, left: seen.left + (seen.id ? 1 : 0) });
  return <Fragment key={seen.left}>{children}</Fragment>;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => createQueryClient({ queries: { staleTime: 30_000, retry: noRetryOn4xx, refetchOnWindowFocus: false } }));
  useEffect(() => onSessionEnded(() => {
    // Avant de vider l'écran : la même personne retrouvera sa saisie
    keepInput(accountOf(client));
    // Un visiteur n'a pas de session à finir : il est peut-être en train de se connecter pour accepter
    if (accountOf(client)) leaveInvitation(window.location.pathname);
    forgetSession(client);
  }), [client]);
  useEffect(() => registerClient(client), [client]);
  useEffect(() => followOtherTabs(client), [client]);
  return (
    <QueryClientProvider client={client}>
      <NuqsAdapter>
        <ByAccount>{children}</ByAccount>
        <LogoutQuestion />
      </NuqsAdapter>
      <Toast.Provider placement="bottom" />
    </QueryClientProvider>
  );
}
