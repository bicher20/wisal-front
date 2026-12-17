'use client';

import { Button, Checkbox, Label, TextArea, TextField, toast } from '@heroui/react';
import { CheckCircle, Heart, Phone } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { loginHref, useMe } from '@/lib/session';

type Props = { listingId: string; slug: string; title: string; contactMode: 'wisal' | 'direct' };

/**
 * Prise de contact : crée un lead côté équipe Wisal (mode « wisal ») ou ouvre l'échange direct avec l'annonceur.
 * Connexion obligatoire : chaque demande est rattachée à un compte vérifié (moins de spam, suivi dans l'espace).
 */
export function ContactPanel({ listingId, slug, title, contactMode }: Props) {
  const { data: me, isPending } = useMe();
  const [message, setMessage] = useState(`Bonjour, je suis intéressé(e) par « ${title} ». Pouvez-vous me recontacter pour organiser une visite ?`);
  const [consent, setConsent] = useState(false);
  const [phone, setPhone] = useState<string | null>(null);
  const qc = useQueryClient();

  const send = useMutation({
    mutationFn: () => {
      const p = new URLSearchParams(window.location.search);
      return clientFetch(`/api/immo/listings/${listingId}/contact`, {
        body: {
          message,
          partnerConsent: consent,
          source: { utmSource: p.get('utm_source') ?? undefined, utmMedium: p.get('utm_medium') ?? undefined, utmCampaign: p.get('utm_campaign') ?? undefined, landingPage: window.location.pathname },
        },
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-requests'] }),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Envoi impossible. Réessayez.'),
  });

  const revealPhone = useMutation({
    mutationFn: () => clientFetch<{ phone: string }>(`/api/immo/listings/${listingId}/phone`),
    onSuccess: (r) => setPhone(r.phone),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Numéro indisponible.'),
  });

  if (isPending) return <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" />;

  if (!me)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-ink">Intéressé par ce bien ?</h2>
        <p className="text-sm text-subtle">Créez un compte gratuit ou connectez-vous : l’équipe Wisal vous rappelle et organise la visite.</p>
        <Link href={loginHref(`/immo/annonce/${slug}`)} className="flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white hover:bg-brand-ink">
          Se connecter pour contacter
        </Link>
        <Link href={`/inscription?suite=${encodeURIComponent(`/immo/annonce/${slug}`)}`} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
          Créer un compte
        </Link>
      </div>
    );

  if (send.isSuccess)
    return (
      <div className="flex flex-col items-start gap-3" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-ink">Demande envoyée</h2>
        <p className="text-sm text-subtle">{contactMode === 'wisal' ? 'Un conseiller Wisal vous rappelle sous 2 heures ouvrées.' : 'L’annonceur a reçu votre message.'} Vous suivez l’échange dans votre espace.</p>
        <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">Voir mes demandes</Link>
      </div>
    );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        send.mutate();
      }}
    >
      <h2 className="text-lg font-bold text-ink">{contactMode === 'wisal' ? 'Être rappelé par Wisal' : 'Contacter l’annonceur'}</h2>
      <TextField value={message} onChange={setMessage} isRequired minLength={10} maxLength={3000} className="w-full">
        <Label>Votre message</Label>
        <TextArea rows={5} className="w-full" />
      </TextField>
      <Checkbox isSelected={consent} onChange={setConsent} className="items-start">
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          J’accepte d’être recontacté par des partenaires Wisal (financement, équipement).
        </Checkbox.Content>
      </Checkbox>
      <Button type="submit" isPending={send.isPending} className="h-12 w-full bg-brand font-semibold text-white">
        Envoyer ma demande
      </Button>
      {contactMode === 'direct' &&
        (phone ? (
          <a href={`tel:${phone}`} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-line font-semibold text-ink">
            <Phone size={18} aria-hidden /> {phone}
          </a>
        ) : (
          <Button variant="outline" isPending={revealPhone.isPending} onPress={() => revealPhone.mutate()} className="h-12 w-full">
            <Phone size={18} aria-hidden /> Afficher le numéro
          </Button>
        ))}
      <p className="text-xs text-subtle-2">Vos coordonnées ne sont transmises qu’à l’équipe Wisal et à l’annonceur de ce bien.</p>
    </form>
  );
}

export function FavoriteButton({ listingId, slug }: { listingId: string; slug: string }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const favs = useQuery({ queryKey: ['favorites'], enabled: !!me, queryFn: () => clientFetch<{ items: { id: string }[] }>('/api/favorites') });
  const on = !!favs.data?.items.some((f) => f.id === listingId);
  const toggle = useMutation({
    mutationFn: async () => {
      await clientFetch(`/api/immo/listings/${listingId}/favorite`, { method: on ? 'DELETE' : 'POST' });
      return !on;
    },
    onSuccess: (now) => {
      void qc.invalidateQueries({ queryKey: ['favorites'] });
      toast(now ? 'Ajouté à vos favoris' : 'Retiré de vos favoris');
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Action impossible.'),
  });
  if (!me)
    return (
      <Link href={loginHref(`/immo/annonce/${slug}`)} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-card px-3 text-sm font-semibold text-ink hover:bg-page">
        <Heart size={18} aria-hidden /> Sauvegarder
      </Link>
    );
  return (
    <Button variant="outline" size="sm" aria-pressed={on} isPending={toggle.isPending} onPress={() => toggle.mutate()} className="h-10">
      <Heart size={18} weight={on ? 'fill' : 'regular'} className={on ? 'text-brand' : ''} aria-hidden /> {on ? 'Sauvegardé' : 'Sauvegarder'}
    </Button>
  );
}
