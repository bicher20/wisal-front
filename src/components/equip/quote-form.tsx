'use client';

import { Button, Checkbox, Input, Label, TextArea, TextField, toast } from '@heroui/react';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { loginHref, useMe } from '@/lib/session';

type Action = 'quote' | 'demo' | 'callback';
const ACTIONS: [Action, string][] = [
  ['quote', 'Devis'],
  ['demo', 'Démonstration'],
  ['callback', 'Être rappelé'],
];

/** Demande de devis, de démonstration ou de rappel pour un ou plusieurs produits : lead traité par l'équipe Wisal. */
export function QuoteForm({ productIds, productName, defaultAction = 'quote' }: { productIds: string[]; productName: string; defaultAction?: Action }) {
  const { data: me, isPending } = useMe();
  const pathname = usePathname();
  const [action, setAction] = useState<Action>(defaultAction);
  const [message, setMessage] = useState('');
  const [city, setCity] = useState('');
  const [financing, setFinancing] = useState(false);
  const [consent, setConsent] = useState(false);
  const send = useMutation({
    mutationFn: () => {
      const p = new URLSearchParams(window.location.search);
      const source: Record<string, string> = { landingPage: window.location.pathname };
      for (const [param, key] of [['utm_source', 'utmSource'], ['utm_medium', 'utmMedium'], ['utm_campaign', 'utmCampaign']] as const) {
        const v = p.get(param);
        if (v) source[key] = v.slice(0, 200);
      }
      return clientFetch<{ reference: string }>('/api/equip/requests', {
        body: { productIds, action, message: message.trim() || undefined, city: city.trim() || undefined, wantsFinancing: financing, partnerConsent: consent, source },
      });
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Envoi impossible. Réessayez.'),
  });

  if (isPending) return <div className="h-72 animate-pulse rounded-[var(--radius)] bg-page" />;

  if (!me)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-ink">Devis ou démonstration</h2>
        <p className="text-sm text-subtle">Créez un compte gratuit ou connectez-vous : un conseiller Wisal vous envoie un devis avec livraison, installation et formation.</p>
        <Link href={loginHref(pathname)} className="flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white">
          Se connecter pour demander un devis
        </Link>
        <Link href={`/inscription?suite=${encodeURIComponent(pathname)}`} className="flex h-12 items-center justify-center rounded-xl border border-line font-semibold text-ink hover:bg-page">
          Créer un compte
        </Link>
      </div>
    );

  if (send.isSuccess)
    return (
      <div className="flex flex-col items-start gap-3" role="status">
        <CheckCircle size={36} weight="fill" className="text-ok" aria-hidden />
        <h2 className="text-lg font-bold text-ink">Demande envoyée</h2>
        <p className="text-sm text-subtle">Référence {send.data.reference}. Un conseiller Wisal vous recontacte sous 2 heures ouvrées.</p>
        <Link href="/espace/demandes" className="text-sm font-semibold text-brand-ink hover:underline">Suivre ma demande</Link>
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
      <h2 className="text-lg font-bold text-ink">Demander à Wisal</h2>
      <div role="radiogroup" aria-label="Type de demande" className="grid grid-cols-3 gap-1 rounded-2xl bg-page p-1">
        {ACTIONS.map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={action === v} onClick={() => setAction(v)} className={`h-10 rounded-xl px-2 text-sm font-medium transition-colors ${action === v ? 'bg-card text-ink shadow-card' : 'text-subtle hover:text-ink'}`}>
            {l}
          </button>
        ))}
      </div>
      <TextField value={city} onChange={setCity} maxLength={80} autoComplete="address-level2">
        <Label>Ville du cabinet</Label>
        <Input placeholder="Casablanca" />
      </TextField>
      <TextField value={message} onChange={setMessage} maxLength={3000}>
        <Label>Précisions (facultatif)</Label>
        <TextArea rows={3} placeholder={`Ex. : délai souhaité, configuration de « ${productName} »…`} />
      </TextField>
      <Checkbox isSelected={financing} onChange={setFinancing}>
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          Je souhaite une proposition de financement (crédit ou leasing).
        </Checkbox.Content>
      </Checkbox>
      <Checkbox isSelected={consent} onChange={setConsent}>
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          J’accepte d’être recontacté par des partenaires Wisal.
        </Checkbox.Content>
      </Checkbox>
      <Button type="submit" isPending={send.isPending} className="h-12 w-full bg-brand font-semibold text-white">
        {action === 'demo' ? 'Demander une démonstration' : action === 'callback' ? 'Être rappelé' : 'Recevoir mon devis'}
      </Button>
    </form>
  );
}
