'use client';

import { toast } from '@heroui/react';
import { FileText } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery } from '@tanstack/react-query';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { mad } from '@/lib/designbuild/format';
import type { DesignBuildMeta } from '@/lib/designbuild/types';
import { env } from '@/lib/env';

export function useDesignBuildMeta() {
  return useQuery({ queryKey: ['designbuild-meta'], staleTime: 3_600_000, queryFn: () => clientFetch<DesignBuildMeta>('/api/pros/meta') });
}

/** Résumé lisible d'un brief ou d'une demande de devis. */
export function projectFacts(details: Record<string, unknown>, meta: DesignBuildMeta | undefined): [string, string][] {
  const d = details as Record<string, number | string | boolean | string[] | undefined>;
  const out: [string, string][] = [];
  if (d.surfaceM2) out.push(['Surface', `${d.surfaceM2} m²`]);
  if (d.chairs) out.push(['Fauteuils', String(d.chairs)]);
  if (typeof d.budgetMad === 'number') out.push(['Budget indicatif', mad(d.budgetMad)]);
  if (typeof d.timeline === 'string') out.push(['Démarrage', meta?.timelines[d.timeline] ?? d.timeline]);
  if (typeof d.premises === 'string') out.push(['Local', meta?.premises[d.premises] ?? d.premises]);
  const list = (Array.isArray(d.services) ? d.services : Array.isArray(d.trades) ? d.trades : []) as string[];
  if (list.length) out.push([Array.isArray(d.trades) ? 'Corps de métier' : 'Prestations', list.map((s) => meta?.designServices[s] ?? meta?.buildTrades[s] ?? s).join(', ')]);
  if (d.needsRadiology === true) out.push(['Radiologie', 'Oui']);
  if (d.hasPlans === true) out.push(['Plans', 'Déjà disponibles']);
  return out;
}

export function Facts({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-subtle-2">{k}</dt>
          <dd className="font-medium text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Ouvre un document par lien signé (5 minutes), après contrôle d'accès côté API. */
export function useOpenDocument() {
  return useMutation({
    mutationFn: (docId: string) => clientFetch<{ url: string }>(`/api/projects/documents/${docId}/link`),
    onSuccess: (r) => window.open(`${env.NEXT_PUBLIC_API_URL}${r.url}`, '_blank', 'noopener'),
    onError: (e) => toast.danger(errorMessage(e)),
  });
}

export function DocButton({ id, label, open }: { id: string; label: string; open: ReturnType<typeof useOpenDocument> }) {
  return (
    <button type="button" onClick={() => open.mutate(id)} disabled={open.isPending} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink hover:underline disabled:opacity-60">
      <FileText size={16} aria-hidden /> {label}
    </button>
  );
}

export const FORWARD_STATUS: Record<string, { label: string; tone: string }> = {
  sent: { label: 'Nouvelle', tone: 'bg-brand text-white' },
  viewed: { label: 'À traiter', tone: 'bg-brand-soft text-brand-ink' },
  quoted: { label: 'Devis envoyé', tone: 'bg-ok-soft text-ok' },
  declined: { label: 'Déclinée', tone: 'bg-page text-subtle-2' },
};

export const PROFILE_STATUS: Record<string, { label: string; tone: string }> = {
  draft: { label: 'Brouillon', tone: 'bg-page text-subtle' },
  pending: { label: 'En vérification', tone: 'bg-brand-soft text-brand-ink' },
  published: { label: 'En ligne', tone: 'bg-ok-soft text-ok' },
  rejected: { label: 'À corriger', tone: 'bg-danger/10 text-danger' },
  suspended: { label: 'Suspendu', tone: 'bg-page text-subtle-2' },
};
