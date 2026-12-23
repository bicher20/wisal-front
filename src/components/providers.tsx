'use client';

import { Toast } from '@heroui/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { useEffect, useState } from 'react';
import { ApiError } from '@/lib/api';
import { createQueryClient } from '@/lib/query-client';
import { forgetSession } from '@/lib/session';
import { onSessionEnded } from '@/lib/session-refresh';

/** Une seule nouvelle tentative, et aucune pour un refus métier (4xx : droits, introuvable) : message affiché tout de suite. */
const noRetryOn4xx = (failures: number, e: unknown) => failures < 1 && !(e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429);

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => createQueryClient({ queries: { staleTime: 30_000, retry: noRetryOn4xx, refetchOnWindowFocus: false } }));
  useEffect(() => onSessionEnded(() => forgetSession(client)), [client]);
  return (
    <QueryClientProvider client={client}>
      <NuqsAdapter>{children}</NuqsAdapter>
      <Toast.Provider placement="bottom" />
    </QueryClientProvider>
  );
}
