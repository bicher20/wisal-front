'use client';
import { clabel, dictArray } from '@/lib/content/current';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Checkbox, Input, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { FieldError } from '@/components/forms/field-error';
import { AccordsFormulaire } from '@/components/consents/accords-formulaire';
import { Label } from '@/components/ui/field-label';
import { useAccords } from '@/lib/consents';
import { RattacherProjet } from '@/components/cabinet/rattacher-projet';
import { useChampRepris, useRattachement } from '@/lib/cabinet/rattachement';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GuestContactFields, guestContactFrom } from '@/components/forms/guest-contact-fields';
import { ApiError, clientFetch } from '@/lib/api';
import { fieldErrors } from '@/lib/auth';
import { Unavailable } from '@/components/unavailable';
import { loginHref, useMe } from '@/lib/session';
import { onRadioKeys } from '@/lib/radio-keys';

type Action = 'quote' | 'demo' | 'callback';
// @dictionnaire option.actions_devis_equipement
const ACTIONS: [Action, string][] = dictArray<[Action, string]>([
  ['quote', 'Devis'],
  ['demo', 'Démonstration'],
  ['callback', 'Être rappelé'],
], ([v, l]) => [v, clabel('option.actions_devis_equipement', v, l)]);

type Props = { productIds: string[]; productName: string };

/**
 * Demande depuis une fiche : d'abord les actions, puis le formulaire à leur place quand on en choisit une. La fiche reste
 * lisible (prix, caractéristiques) tant que la personne n'a rien demandé.
 */
export function QuoteStart(props: Props) {
  const { t: tf } = useDictionary();
  const [action, setAction] = useState<Action | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (action) box.current?.focus();
  }, [action]);
  if (action)
    return (
      <div ref={box} tabIndex={-1} className="!outline-none">
        <QuoteForm {...props} defaultAction={action} />
      </div>
    );
  return (
    <div className="flex flex-col gap-3">
      <Button onPress={() => setAction('quote')} className="h-13 w-full bg-brand font-semibold text-white shadow-cta">{tf('site.equipement.demander_un_devis', 'Demander un devis')}</Button>
      <div className="flex flex-wrap gap-x-5">
        <button type="button" onClick={() => setAction('demo')} className="min-h-11 text-sm font-semibold text-brand-ink hover:underline">{tf('site.equipement.demander_une_demonstration', 'Demander une démonstration')}</button>
        <button type="button" onClick={() => setAction('callback')} className="min-h-11 text-sm font-semibold text-brand-ink hover:underline">{tf('site.equipement.etre_rappele', 'Être rappelé')}</button>
      </div>
      <p className="text-sm text-subtle">{tf('site.equipement.demande_gratuite', 'Demande gratuite et sans engagement. Vos coordonnées vont à l’équipe Wisal.')}</p>
    </div>
  );
}

/**
 * Demande de devis, de démonstration ou de rappel pour un ou plusieurs produits : lead traité par l'équipe Wisal.
 * Sans compte : nom, téléphone et email (piège à robots inclus).
 */
export function QuoteForm({ productIds, productName, defaultAction = 'quote' }: Props & { defaultAction?: Action }) {
  const { t: tf } = useDictionary();
  const { data: me, isPending, refetch, unreadable } = useMe();
  const pathname = usePathname();
  const [action, setAction] = useState<Action>(defaultAction);
  const [message, setMessage] = useState('');
  const lien = useRattachement();
  const ville = useChampRepris<string>(undefined, lien.projet?.city, '');
  const [financing, setFinancing] = useState(false);
  const accords = useAccords('equip');
  const send = useMutation({
    mutationFn: (guest?: ReturnType<typeof guestContactFrom>) => {
      const p = new URLSearchParams(window.location.search);
      const source: Record<string, string> = { landingPage: window.location.pathname };
      for (const [param, key] of [['utm_source', 'utmSource'], ['utm_medium', 'utmMedium'], ['utm_campaign', 'utmCampaign']] as const) {
        const v = p.get(param);
        if (v) source[key] = v.slice(0, 200);
      }
      return clientFetch<{ reference: string }>('/api/equip/requests', {
        body: { ...guest, productIds, action, message: message.trim() || undefined, city: ville.value.trim() || undefined, wantsFinancing: financing, ...accords.body(), ...lien.corps(), source },
      });
    },
    onSuccess: () => lien.envoye(),
    onError: (e) => lien.refuse(e) || accords.refused(e) || toast.danger(e instanceof ApiError ? e.message : tf('site.equipement.envoi_impossible_reessayez', 'Envoi impossible. Réessayez.')),
  });

  const errors = useMemo(() => fieldErrors(send.error), [send.error]);

  if (unreadable) return <Unavailable onRetry={() => void refetch()} />;
  if (isPending || lien.attente) return <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" />;

  if (send.isSuccess)
    return (
      <div className="flex flex-col items-start gap-3" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-brand-ink">{tf('site.equipement.demande_envoyee', 'Demande envoyée')}</h2>
        <p className="text-sm text-subtle">{tf('site.equipement.reference', 'Référence') + ' '}{send.data.reference}{tf('site.equipement.un_conseiller_wisal_vous_recontacte_sous', '. Un conseiller Wisal vous recontacte sous 2 heures ouvrées.')}</p>
        {me ? (
          <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">{tf('site.equipement.suivre_ma_demande', 'Suivre ma demande')}</Link>
        ) : (
          <Link href={`/inscription?suite=${encodeURIComponent('/espace/demandes')}`} className="text-sm font-semibold text-brand-ink hover:underline">{tf('site.equipement.creer_mon_compte_pour_la_suivre_meme', 'Créer mon compte pour la suivre (même email)')}</Link>
        )}
      </div>
    );

  return (
    <Form
      data-stats-form="devis-equipement"
      saisie={{ nom: 'devis', pour: productIds.join() }}
      validationErrors={errors}
      className="relative flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        send.mutate(me ? undefined : guestContactFrom(Object.fromEntries(new FormData(e.currentTarget))));
      }}
    >
      <h2 className="text-lg font-bold text-brand-ink">{tf('site.equipement.demander_a_wisal', 'Demander à Wisal')}</h2>
      <div role="radiogroup" onKeyDown={onRadioKeys} aria-required aria-label={tf('site.equipement.type_de_demande', 'Type de demande')} className="grid grid-cols-3 gap-1 rounded-2xl bg-page p-1">
        {ACTIONS.map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={action === v} tabIndex={action === v ? 0 : -1} onClick={() => setAction(v)} className={`min-h-11 rounded-xl px-1 text-[0.8125rem] leading-tight sm:px-2 sm:text-sm font-medium transition-colors ${action === v ? 'bg-card text-ink shadow-card' : 'text-subtle hover:text-ink'}`}>
            {l}
          </button>
        ))}
      </div>
      {!me && <GuestContactFields />}
      <RattacherProjet lien={lien} repris={[ville.repris && tf('projet.repris.ville', 'ville')]} />
      <TextField name="city" value={ville.value} onChange={ville.set} maxLength={80} autoComplete="address-level2">
        <Label optional>{tf('site.equipement.ville_du_cabinet', 'Ville du cabinet')}</Label>
        <Input placeholder={tf('site.equipement.casablanca', 'Casablanca')} />
        <FieldError />
      </TextField>
      <TextField name="message" value={message} onChange={setMessage} maxLength={3000}>
        <Label>{tf('site.equipement.precisions_facultatif', 'Précisions (facultatif)')}</Label>
        <TextArea rows={3} placeholder={tf('site.equipement.ex_delai_souhaite_configuration_de', 'Ex. : délai souhaité, configuration de « {productName} »…', { productName })} />
        <FieldError />
      </TextField>
      <Checkbox isSelected={financing} onChange={setFinancing}>
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          {tf('site.equipement.je_souhaite_une_proposition_de', 'Je souhaite une proposition de financement (crédit ou leasing).')}</Checkbox.Content>
      </Checkbox>
      <AccordsFormulaire accords={accords} />
      <Button type="submit" isPending={send.isPending} className="h-12 w-full bg-brand font-semibold text-white">
        {action === 'demo' ? tf('site.equipement.demander_une_demonstration', 'Demander une démonstration') : action === 'callback' ? tf('site.equipement.etre_rappele', 'Être rappelé') : tf('site.equipement.recevoir_mon_devis', 'Recevoir mon devis')}
      </Button>
      {!me && (
        <p className="text-xs text-subtle-2">
          {tf('site.equipement.deja_inscrit', 'Déjà inscrit ?') + ' '}<Link href={loginHref(pathname)} className="font-semibold text-brand-ink hover:underline">{tf('site.equipement.se_connecter', 'Se connecter')}</Link>. {tf('site.equipement.coordonnees_destinataires', 'Vos coordonnées vont à l’équipe Wisal. Personne d’autre ne les reçoit sans votre accord.')}</p>
      )}
    </Form>
  );
}
