'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Checkbox, Input, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { CheckCircle, Heart, Phone } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { fieldErrors } from '@/lib/auth';
import { loginHref, useMe } from '@/lib/session';

type Props = { listingId: string; slug: string; title: string; contactMode: 'wisal' | 'direct' };

/**
 * Prise de contact : la demande arrive toujours à l'équipe Wisal (CRM). Le mode « direct » affiche en plus le numéro de
 * l'annonceur ; il ne lui transmet pas le message, l'écran ne doit donc pas le laisser croire (A01-12).
 * Connexion obligatoire : chaque demande est rattachée à un compte vérifié (moins de spam, suivi dans l'espace).
 */
export function ContactPanel({ listingId, slug, title, contactMode }: Props) {
  const { t: tf } = useDictionary();
  const { data: me, isPending } = useMe();
  const [message, setMessage] = useState(() => tf('site.immo.message_defaut', 'Bonjour, je suis intéressé(e) par « {titre} ». Pouvez-vous me recontacter pour organiser une visite ?', { titre: title }));
  const [consent, setConsent] = useState(false);
  const [phone, setPhone] = useState<string | null>(null);
  const qc = useQueryClient();

  const send = useMutation({
    mutationFn: () => clientFetch(`/api/immo/listings/${listingId}/contact`, { body: { message, partnerConsent: consent, source: utm() } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-requests'] }),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tf('site.immo.envoi_impossible_reessayez', 'Envoi impossible. Réessayez.')),
  });

  const revealPhone = useMutation({
    mutationFn: () => clientFetch<{ phone: string }>(`/api/immo/listings/${listingId}/phone`),
    onSuccess: (r) => setPhone(r.phone),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tf('site.immo.numero_indisponible', 'Numéro indisponible.')),
  });

  const errors = useMemo(() => fieldErrors(send.error), [send.error]);

  if (isPending) return <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" />;

  if (!me) return <GuestContact listingId={listingId} slug={slug} title={title} contactMode={contactMode} />;

  if (send.isSuccess)
    return (
      <div className="flex flex-col items-start gap-3" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-brand-ink">{tf('site.immo.demande_envoyee', 'Demande envoyée')}</h2>
        <p className="text-sm text-subtle">{tf('site.immo.l_equipe_wisal_a_recu_votre_demande', 'L’équipe Wisal a reçu votre demande : un conseiller vous rappelle sous 2 heures ouvrées.')}{' ' + tf('site.immo.vous_suivez_l_echange_dans_votre_espace', 'Vous suivez l’échange dans votre espace.')}</p>
        <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">{tf('site.immo.voir_mes_demandes', 'Voir mes demandes')}</Link>
      </div>
    );

  return (
    <Form
      saisie={`contact:${listingId}`}
      validationErrors={errors}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        send.mutate();
      }}
    >
      <h2 className="text-lg font-bold text-brand-ink">{contactMode === 'wisal' ? tf('site.immo.etre_rappele_par_wisal', 'Être rappelé par Wisal') : tf('site.immo.contacter_l_annonceur', 'Contacter l’annonceur')}</h2>
      <TextField name="message" value={message} onChange={setMessage} isRequired minLength={10} maxLength={3000} className="w-full">
        <Label>{tf('site.immo.votre_message', 'Votre message')}</Label>
        <TextArea rows={5} className="w-full" />
        <FieldError />
      </TextField>
      <Checkbox isSelected={consent} onChange={setConsent} className="items-start">
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          {tf('site.immo.j_accepte_d_etre_recontacte_par_des', 'J’accepte d’être recontacté par des partenaires Wisal (financement, équipement).')}</Checkbox.Content>
      </Checkbox>
      <Button type="submit" isPending={send.isPending} className="h-12 w-full bg-brand font-semibold text-white">
        {tf('site.immo.envoyer_ma_demande', 'Envoyer ma demande')}</Button>
      {contactMode === 'direct' &&
        (phone ? (
          <a href={`tel:${phone}`} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-line font-semibold text-ink">
            <Phone size={18} aria-hidden /> {phone}
          </a>
        ) : (
          <Button variant="outline" isPending={revealPhone.isPending} onPress={() => revealPhone.mutate()} className="h-12 w-full">
            <Phone size={18} aria-hidden />{' ' + tf('site.immo.afficher_le_numero', 'Afficher le numéro')}</Button>
        ))}
      <p className="text-xs text-subtle-2">{tf('site.immo.vos_coordonnees_ne_sont_transmises_qu_a', 'Vos coordonnées ne sont transmises qu’à l’équipe Wisal et à l’annonceur de ce bien.')}</p>
    </Form>
  );
}

/** `round` : bouton rond posé sur la photo d'une carte d'annonce (maquette : favori rond en haut à droite). */
export function FavoriteButton({ listingId, slug, round = false }: { listingId: string; slug: string; round?: boolean }) {
  const { t: tf } = useDictionary();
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
      toast(now ? tf('site.immo.ajoute_a_vos_favoris', 'Ajouté à vos favoris') : tf('site.immo.retire_de_vos_favoris', 'Retiré de vos favoris'));
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tf('site.immo.action_impossible', 'Action impossible.')),
  });
  const roundCls = 'relative z-10 flex size-11 items-center justify-center rounded-full bg-card/95 text-brand-ink shadow-card transition-colors hover:bg-card';
  if (round) {
    const label = on ? tf('site.immo.retirer_des_favoris', 'Retirer des favoris') : tf('site.immo.ajouter_aux_favoris', 'Ajouter aux favoris');
    if (!me)
      return (
        <Link href={loginHref(`/immo/annonce/${slug}`)} aria-label={label} className={roundCls}>
          <Heart size={20} aria-hidden />
        </Link>
      );
    return (
      <button type="button" aria-label={label} aria-pressed={on} disabled={toggle.isPending} onClick={() => toggle.mutate()} className={roundCls}>
        <Heart size={20} weight={on ? 'fill' : 'regular'} className={on ? 'text-brand' : ''} aria-hidden />
      </button>
    );
  }
  if (!me)
    return (
      <Link href={loginHref(`/immo/annonce/${slug}`)} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-card px-3 text-sm font-semibold text-ink hover:bg-page">
        <Heart size={18} aria-hidden />{' ' + tf('site.immo.sauvegarder', 'Sauvegarder')}</Link>
    );
  return (
    <Button variant="outline" size="sm" aria-pressed={on} isPending={toggle.isPending} onPress={() => toggle.mutate()} className="h-10">
      <Heart size={18} weight={on ? 'fill' : 'regular'} className={on ? 'text-brand' : ''} aria-hidden /> {on ? tf('site.immo.sauvegarde', 'Sauvegardé') : tf('site.immo.sauvegarder', 'Sauvegarder')}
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
  const { t: tf } = useDictionary();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: (b: Record<string, unknown>) => clientFetch('/api/immo/listings/' + listingId + '/contact', { body: b }),
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(e instanceof ApiError ? e.message : tf('site.immo.envoi_impossible_reessayez', 'Envoi impossible. Réessayez.'));
    },
  });

  if (sentTo)
    return (
      <div className="flex flex-col items-start gap-3" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-brand-ink">{tf('site.immo.demande_envoyee', 'Demande envoyée')}</h2>
        <p className="text-sm text-subtle">{tf('site.immo.l_equipe_wisal_a_recu_votre_demande', 'L’équipe Wisal a reçu votre demande : un conseiller vous rappelle sous 2 heures ouvrées.')}{' ' + tf('site.immo.une_confirmation_part_a', 'Une confirmation part à') + ' '}{sentTo}.</p>
        <Link href={`/inscription?suite=${encodeURIComponent(`/immo/annonce/${slug}`)}`} className="flex h-11 w-full items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
          {tf('site.immo.creer_un_compte_pour_suivre_ma_demande', 'Créer un compte pour suivre ma demande')}</Link>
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
      <h2 className="text-lg font-bold text-brand-ink">{contactMode === 'wisal' ? tf('site.immo.etre_rappele_par_wisal', 'Être rappelé par Wisal') : tf('site.immo.contacter_l_annonceur', 'Contacter l’annonceur')}</h2>
      <TextField name="name" isRequired minLength={2} maxLength={120} autoComplete="name">
        <Label>{tf('site.immo.nom_complet', 'Nom complet')}</Label>
        <Input />
        <FieldError />
      </TextField>
      <TextField name="phone" type="tel" isRequired autoComplete="tel">
        <Label>{tf('site.immo.telephone', 'Téléphone')}</Label>
        <Input placeholder={tf('site.immo.ex_06_12_34_56_78', 'Ex. : 06 12 34 56 78')} />
        <FieldError />
      </TextField>
      <TextField name="email" type="email" isRequired autoComplete="email">
        <Label>{tf('site.immo.email', 'Email')}</Label>
        <Input placeholder={tf('site.immo.vous_exemple_ma', 'vous@exemple.ma')} />
        <FieldError />
      </TextField>
      <TextField name="message" isRequired minLength={10} maxLength={3000} defaultValue={tf('site.immo.message_defaut', 'Bonjour, je suis intéressé(e) par « {titre} ». Pouvez-vous me recontacter pour organiser une visite ?', { titre: title })}>
        <Label>{tf('site.immo.message', 'Message')}</Label>
        <TextArea rows={4} />
        <FieldError />
      </TextField>
      {/* Piège à robots : invisible et ignoré par les lecteurs d'écran */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {tf('site.immo.site_web', 'Site web')}<input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Checkbox isSelected={consent} onChange={setConsent}>
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          {tf('site.immo.j_accepte_d_etre_recontacte_par_des', 'J’accepte d’être recontacté par des partenaires Wisal (financement, équipement).')}</Checkbox.Content>
      </Checkbox>
      <Button type="submit" isPending={send.isPending} className="h-12 w-full bg-brand font-semibold text-white">{tf('site.immo.envoyer_ma_demande', 'Envoyer ma demande')}</Button>
      <p className="text-xs text-subtle-2">
        {tf('site.immo.deja_inscrit', 'Déjà inscrit ?') + ' '}<Link href={loginHref(`/immo/annonce/${slug}`)} className="font-semibold text-brand-ink hover:underline">{tf('site.immo.se_connecter', 'Se connecter')}</Link>{tf('site.immo.vos_coordonnees_ne_sont_transmises_qu_a_2', '. Vos coordonnées ne sont transmises qu’à l’équipe Wisal et à l’annonceur.')}</p>
    </Form>
  );
}
