import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, clientFetch } from './api';

/**
 * Accords de partage par destinataire nommé (A06-1). Seul endroit du site qui connaît la forme de l'API : l'empreinte
 * (`version`) couvre le texte ET le nom d'UN destinataire ; elle est renvoyée telle quelle avec l'accord, jamais réutilisée
 * pour un autre. `text` est la phrase entière, à afficher telle quelle, en texte simple.
 */
export type Offer = { name: string; version: string; text: string };
/** Case affichée dans un formulaire : `key` distingue un partenaire d'un professionnel. */
export type FormOffer = Offer & { key: string; id: string };

/** Accords d'une demande, tels que l'API les rend dans l'espace et par le lien reçu par e-mail. */
export type LeadConsents = {
  consents: { partnerId: string; partnerName: string; grantedAt: string; withdrawnAt: string | null; offer: { version: string; text: string } | null }[];
  consentRequests: { partnerId: string; partnerName: string; version: string; text: string }[];
  /** Accord général d'avant le 24/12/2026 : historique, il ne permet plus aucune transmission. */
  generalConsentAt: string | null;
};
/** Professionnel sollicité pour un projet, et ce que le client lit avant de l'accepter. */
export type ProjectProfessional = { forwardId: string; name: string; slug: string; consentAt: string | null; /** null : professionnel qui ne peut plus être accepté. */ consent: Offer | null; /** false : l'API refuserait l'accord ; absent : version antérieure. */ canConsent?: boolean };

type Consents = { partnerConsents?: { partnerId: string; consentVersion: string }[]; professionalConsents?: { profileId: string; consentVersion: string }[] };

/** Le texte ou le nom lu n'est plus le bon, ou le destinataire n'est plus proposé : à relire. */
export const mustReread = (e: unknown): e is ApiError => e instanceof ApiError && ['CONSENT_TEXT_CHANGED', 'PARTNER_UNAVAILABLE'].includes(e.code);

// Relu à chaque ouverture d'un formulaire, jamais en cours de saisie : le texte coché est celui qui est à l'écran
const READ = { staleTime: Infinity, gcTime: 0, retry: false, refetchOnReconnect: false } as const;

/**
 * Cases d'accord d'un formulaire de demande. Liste illisible (panne, ancienne API sans cette route) : aucune case, et rien
 * n'est envoyé ; la demande part sans accord. `profileIds` : professionnels souhaités, pour un projet.
 */
export function useAccords(rubric: string, profileIds: string[] = []) {
  const partners = useQuery({
    queryKey: ['consent-partners', rubric],
    ...READ,
    queryFn: async () => (await clientFetch<{ partners: (Offer & { id: string })[] }>(`/api/consents/partners?rubric=${encodeURIComponent(rubric)}`)).partners.map((p): FormOffer => ({ ...p, key: `partner:${p.id}` })),
  });
  const professionals = useQuery({
    queryKey: ['consent-professionals', ...profileIds],
    ...READ,
    enabled: profileIds.length > 0,
    queryFn: async () => (await clientFetch<{ items: (Offer & { profileId: string })[] }>(`/api/consents/professionals?${new URLSearchParams(profileIds.map((id) => ['profileId', id]))}`)).items.map((p): FormOffer => ({ ...p, id: p.profileId, key: `professional:${p.profileId}` })),
  });
  /** Empreinte lue au moment de cocher : un texte changé depuis décoche la case de lui-même. */
  const [ticked, setTicked] = useState<Record<string, string>>({});
  const [changed, setChanged] = useState<{ message: string } | null>(null);
  const isTicked = (o: FormOffer) => ticked[o.key] === o.version;
  const read = (list: FormOffer[] | undefined) => (list?.length ? list.filter(isTicked) : undefined);

  return {
    offers: [...(professionals.data ?? []), ...(partners.data ?? [])],
    loading: partners.isPending || (profileIds.length > 0 && professionals.isPending),
    isTicked,
    tick: (o: FormOffer, on: boolean) => setTicked(({ [o.key]: _old, ...rest }) => (on ? { ...rest, [o.key]: o.version } : rest)),
    /** Refus à cause d'un accord : le message, et la liste relue. */
    changed,
    /** À joindre à la demande. Aucune case proposée : rien. Cases laissées vides : listes vides, aucun accord. */
    body: (): Consents => {
      const p = read(partners.data);
      const w = read(professionals.data);
      return { ...(p ? { partnerConsents: p.map((o) => ({ partnerId: o.id, consentVersion: o.version })) } : {}), ...(w ? { professionalConsents: w.map((o) => ({ profileId: o.id, consentVersion: o.version })) } : {}) };
    },
    /** À appeler avec le refus de la demande : vrai s'il vient d'un accord, les textes sont alors relus et le message affiché. */
    refused: (e: unknown): boolean => {
      if (!mustReread(e)) return false;
      void Promise.all([partners.refetch(), ...(profileIds.length ? [professionals.refetch()] : [])]).then((r) => {
        // Textes impossibles à relire : aucune case ne reste cochée
        if (r.some((q) => q.isError)) setTicked({});
        setChanged({ message: e.message });
      });
      return true;
    },
  };
}

/** Texte lu avant de s'inscrire à une formation, et sa version à envoyer comme preuve (A03-4). Route absente (404) : le site montre le sien, sans version ; autre erreur : pas d'inscription. */
export const useContactNotice = (courseId: string, enabled: boolean) => useQuery({ queryKey: ['contact-notice', courseId], ...READ, enabled, queryFn: () => clientFetch<Offer>(`/api/academy/courses/${encodeURIComponent(courseId)}/contact-notice`) });

export type Accords = ReturnType<typeof useAccords>;
