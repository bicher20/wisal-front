'use client';

import { Button, Label, TextArea, TextField, toast } from '@heroui/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { formatDate } from '@/lib/format';

type Pack = { key: string; label: string; credits: number; priceMad: number };
type Tx = { id: string; amount: number; reason: string; note: string | null; channel: string | null; createdAt: string };
type Credits = { balance: number; history: Tx[]; packs: Pack[]; costs: { cvUnlock: number } };

const REASON: Record<string, string> = {
  welcome: 'Crédits de bienvenue',
  referral_sponsor: 'Parrainage : filleul inscrit',
  referral_referee: 'Parrainage : bonus d’inscription',
  purchase: 'Pack de crédits',
  admin_adjustment: 'Crédits attribués par l’équipe Wisal',
  spend: 'CV consulté',
};

export default function CreditsPage() {
  const qc = useQueryClient();
  const [pack, setPack] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const q = useQuery({ queryKey: ['credits'], queryFn: () => clientFetch<Credits>('/api/credits') });
  const request = useMutation({
    mutationFn: () => clientFetch<{ reference: string }>('/api/credits/request', { body: { packKey: pack ?? undefined, message: message || undefined } }),
    onSuccess: (r) => {
      toast.success(`Demande ${r.reference} envoyée : l’équipe Wisal vous recontacte.`);
      setMessage('');
      void qc.invalidateQueries({ queryKey: ['my-requests'] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (q.isError) return <p role="alert" className="text-sm text-danger">Impossible de charger vos crédits.</p>;
  const d = q.data;
  return (
    <>
      <PageTitle title="Crédits" subtitle={`Les crédits servent à consulter les CV de Wisal Career (${d.costs.cvUnlock} crédit par CV).`} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-[var(--radius)] border border-line bg-card p-5">
          <h2 className="text-lg font-bold text-ink">Demander des crédits</h2>
          <p className="mt-1 text-sm text-subtle">Choisissez un pack : un conseiller vous contacte pour le règlement et crédite votre compte.</p>
          <div role="radiogroup" aria-label="Pack de crédits" className="mt-4 grid gap-2 sm:grid-cols-3">
            {d.packs.map((p) => {
              const on = pack === p.key;
              return (
                <button key={p.key} type="button" role="radio" aria-checked={on} onClick={() => setPack(on ? null : p.key)} className={`rounded-xl border p-4 text-left transition-colors ${on ? 'border-brand bg-brand-soft' : 'border-line hover:border-line-strong'}`}>
                  <span className="block font-semibold text-ink">{p.label}</span>
                  <span className="block font-display text-2xl font-bold text-ink">{p.credits}</span>
                  <span className="text-xs text-subtle">crédits{p.priceMad ? ` · ${new Intl.NumberFormat('fr-MA').format(p.priceMad)} MAD` : ''}</span>
                </button>
              );
            })}
          </div>
          <TextField value={message} onChange={setMessage} maxLength={1000} className="mt-4">
            <Label>Message (facultatif)</Label>
            <TextArea rows={3} placeholder="Besoin particulier, facture au nom du cabinet…" />
          </TextField>
          <Button isPending={request.isPending} onPress={() => request.mutate()} className="mt-4 bg-brand font-semibold text-white">Envoyer la demande</Button>
        </section>
        <aside className="rounded-[var(--radius)] border border-line bg-card p-5 lg:self-start">
          <p className="text-sm text-subtle">Solde actuel</p>
          <p className="font-display text-5xl font-bold text-ink">{d.balance}</p>
          <p className="text-sm text-subtle">crédit{d.balance > 1 ? 's' : ''}</p>
        </aside>
      </div>
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-bold text-ink">Historique</h2>
        {d.history.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
            {d.history.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  <span className="block text-ink">{REASON[t.reason] ?? t.reason}</span>
                  <span className="text-xs text-subtle">{formatDate(t.createdAt)}{t.note ? ` · ${t.note}` : ''}</span>
                </span>
                <span className={`font-semibold ${t.amount > 0 ? 'text-ok' : 'text-ink'}`}>{t.amount > 0 ? `+${t.amount}` : t.amount}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[var(--radius)] border border-line bg-card p-6 text-sm text-subtle">Aucun mouvement pour l’instant.</p>
        )}
      </section>
    </>
  );
}
