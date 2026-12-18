'use client';

import { Button, Checkbox, FieldError, Form, Input, Label, TextArea, TextField, toast } from '@heroui/react';
import { CheckCircle, Heart, Phone } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { fieldErrors } from '@/lib/auth';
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
    mutationFn: () => clientFetch(`/api/immo/listings/${listingId}/contact`, { body: { message, partnerConsent: consent, source: utm() } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-requests'] }),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Envoi impossible. Réessayez.'),
  });

  const revealPhone = useMutation({
    mutationFn: () => clientFetch<{ phone: string }>(`/api/immo/listings/${listingId}/phone`),
    onSuccess: (r) => setPhone(r.phone),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Numéro indisponible.'),
  });

  if (isPending) return <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" />;

  if (!me) return <GuestContact listingId={listingId} slug={slug} title={title} contactMode={contactMode} />;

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

function utm() {
  const p = new URLSearchParams(window.location.search);
  return { utmSource: p.get('utm_source') ?? undefined, utmMedium: p.get('utm_medium') ?? undefined, utmCampaign: p.get('utm_campaign') ?? undefined, landingPage: window.location.pathname };
}

/**
 * Contact sans compte (comme Mubawab, SeLoger, Zillow) : nom, téléphone, email, message.
 * Le champ « website » est un piège à robots invisible ; la création du compte est proposée après l'envoi.
 */
function GuestContact({ listingId, slug, title, contactMode }: Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: (b: Record<string, unknown>) => clientFetch('/api/immo/listings/' + listingId + '/contact', { body: b }),
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(e instanceof ApiError ? e.message : 'Envoi impossible. Réessayez.');
    },
  });

  if (sentTo)
    return (
      <div className="flex flex-col items-start gap-3" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-ink">Demande envoyée</h2>
        <p className="text-sm text-subtle">{contactMode === 'wisal' ? 'Un conseiller Wisal vous rappelle sous 2 heures ouvrées.' : 'L’annonceur a reçu votre message.'} Une confirmation part à {sentTo}.</p>
        <Link href={`/inscription?suite=${encodeURIComponent(`/immo/annonce/${slug}`)}`} className="flex h-11 w-full items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
          Créer un compte pour suivre ma demande
        </Link>
      </div>
    );

  return (
    <Form
      validationErrors={errors}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        send.mutate(
          { name: f.name, email: f.email, phone: f.phone, message: f.message, partnerConsent: consent, website: f.website || undefined, source: utm() },
          { onSuccess: () => setSentTo(String(f.email)) },
        );
      }}
    >
      <h2 className="text-lg font-bold text-ink">{contactMode === 'wisal' ? 'Être rappelé par Wisal' : 'Contacter l’annonceur'}</h2>
      <TextField name="name" isRequired minLength={2} maxLength={120} autoComplete="name">
        <Label>Nom complet</Label>
        <Input />
        <FieldError />
      </TextField>
      <TextField name="phone" type="tel" isRequired autoComplete="tel">
        <Label>Téléphone</Label>
        <Input placeholder="Ex. : 06 12 34 56 78" />
        <FieldError />
      </TextField>
      <TextField name="email" type="email" isRequired autoComplete="email">
        <Label>Email</Label>
        <Input placeholder="vous@exemple.ma" />
        <FieldError />
      </TextField>
      <TextField name="message" isRequired minLength={10} maxLength={3000} defaultValue={`Bonjour, je suis intéressé(e) par « ${title} ». Pouvez-vous me recontacter pour organiser une visite ?`}>
        <Label>Message</Label>
        <TextArea rows={4} />
        <FieldError />
      </TextField>
      {/* Piège à robots : invisible et ignoré par les lecteurs d'écran */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Site web
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Checkbox isSelected={consent} onChange={setConsent}>
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          J’accepte d’être recontacté par des partenaires Wisal (financement, équipement).
        </Checkbox.Content>
      </Checkbox>
      <Button type="submit" isPending={send.isPending} className="h-12 w-full bg-brand font-semibold text-white">Envoyer ma demande</Button>
      <p className="text-xs text-subtle-2">
        Déjà inscrit ? <Link href={loginHref(`/immo/annonce/${slug}`)} className="font-semibold text-brand-ink hover:underline">Se connecter</Link>. Vos coordonnées ne sont transmises qu’à l’équipe Wisal et à l’annonceur.
      </p>
    </Form>
  );
}
