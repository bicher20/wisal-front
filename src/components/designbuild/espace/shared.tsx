'use client';
import { ct } from '@/lib/content/current';

import { toast } from '@heroui/react';
import { FileText } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery } from '@tanstack/react-query';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { mad } from '@/lib/designbuild/format';
import { SIZE_RULES_DEFAULT } from '@/lib/designbuild/mesures';
import type { DesignBuildMeta } from '@/lib/designbuild/types';
import { env } from '@/lib/env';

export function useDesignBuildMeta() {
  return useQuery({ queryKey: ['designbuild-meta'], staleTime: 3_600_000, queryFn: () => clientFetch<DesignBuildMeta>('/api/pros/meta') });
}

/** Résumé lisible d'un brief ou d'une demande de devis. */
export function projectFacts(details: Record<string, unknown>, meta: DesignBuildMeta | undefined): [string, string][] {
  const d = details as Record<string, number | string | boolean | string[] | undefined>;
  const out: [string, string][] = [];
  // Local encore cherché : les mesures absentes sont dites, le professionnel sait que rien n'a été oublié
  const libre = (meta?.sizeRules ?? SIZE_RULES_DEFAULT).unknownPremises.includes(String(d.premises));
  const inconnu = ct('espace.projets.fait_a_definir', 'Pas encore défini');
  if (!d.surfaceM2 && libre) out.push([ct('espace.projets.fait_surface', 'Surface'), inconnu]);
  if (d.surfaceM2) out.push([ct('espace.projets.fait_surface', 'Surface'), ct('espace.projets.fait_surface_valeur', '{surface} m²', { surface: String(d.surfaceM2) })]);
  if (!d.chairs && libre) out.push([ct('espace.projets.fait_fauteuils', 'Fauteuils'), inconnu]);
  if (d.chairs) out.push([ct('espace.projets.fait_fauteuils', 'Fauteuils'), String(d.chairs)]);
  if (typeof d.budgetMad === 'number') out.push([ct('espace.projets.fait_budget', 'Budget indicatif'), mad(d.budgetMad)]);
  if (typeof d.timeline === 'string') out.push([ct('espace.projets.fait_demarrage', 'Démarrage'), meta?.timelines[d.timeline] ?? d.timeline]);
  if (typeof d.premises === 'string') out.push([ct('espace.projets.fait_local', 'Local'), meta?.premises[d.premises] ?? d.premises]);
  const list = (Array.isArray(d.services) ? d.services : Array.isArray(d.trades) ? d.trades : []) as string[];
  if (list.length) out.push([Array.isArray(d.trades) ? ct('espace.projets.fait_corps_de_metier', 'Corps de métier') : ct('espace.projets.fait_prestations', 'Prestations'), list.map((s) => meta?.designServices[s] ?? meta?.buildTrades[s] ?? s).join(', ')]);
  if (d.needsRadiology === true) out.push([ct('espace.projets.fait_radiologie', 'Radiologie'), ct('espace.projets.oui', 'Oui')]);
  if (d.hasPlans === true) out.push([ct('espace.projets.fait_plans', 'Plans'), ct('espace.projets.plans_disponibles', 'Déjà disponibles')]);
  return out;
}

export function Facts({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-base sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt className="text-sm text-subtle">{k}</dt>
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
    <button type="button" onClick={() => open.mutate(id)} disabled={open.isPending} className="inline-flex min-h-11 items-center gap-1.5 text-base font-semibold text-brand-ink hover:underline disabled:opacity-60">
      <FileText size={16} aria-hidden /> {label}
    </button>
  );
}

// @dictionnaire statut.transmission
export const FORWARD_STATUS: Record<string, { label: string; tone: string }> = {
  sent: { label: 'Nouvelle', tone: 'bg-brand text-white' },
  viewed: { label: 'À traiter', tone: 'bg-brand-soft text-brand-ink' },
  quoted: { label: 'Devis envoyé', tone: 'bg-ok-soft text-ok' },
  declined: { label: 'Déclinée', tone: 'bg-page text-subtle-2' },
};

// @dictionnaire statut.profil_pro
export const PROFILE_STATUS: Record<string, { label: string; tone: string }> = {
  draft: { label: 'Brouillon', tone: 'bg-page text-subtle' },
  pending: { label: 'En vérification', tone: 'bg-brand-soft text-brand-ink' },
  published: { label: 'En ligne', tone: 'bg-ok-soft text-ok' },
  rejected: { label: 'À corriger', tone: 'bg-danger/10 text-danger' },
  suspended: { label: 'Suspendu', tone: 'bg-page text-subtle-2' },
};
