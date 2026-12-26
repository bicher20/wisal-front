'use client';

import { Button, toast } from '@heroui/react';
import { CalendarBlank, LinkSimple, MapPin, Video } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { StaleNotice } from '@/components/stale-notice';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { formatPriceMad, formatSessionDates, REG_STATUS as REG_STATUS_DEFAULT } from '@/lib/academy/format';
import type { MyRegistration } from '@/lib/academy/types';
import { fuseauMaroc } from '@/lib/fuseau';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { useNow } from '@/lib/academy/use-now';
import { submitPaymentForm, type PaymentStart } from '@/lib/payments';
import { useDictionary } from '@/lib/content/use-dictionary';

export default function MyTrainings() {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['academy-my-registrations'], queryFn: () => clientFetch<{ items: MyRegistration[] }>('/api/academy/my-registrations') });
  const orgs = useQuery({ queryKey: ['academy-my-orgs'], queryFn: () => clientFetch<{ items: { id: string }[] }>('/api/academy/manage/organizations') });
  const cancel = useMutation({
    mutationFn: (id: string) => clientFetch(`/api/academy/registrations/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      toast(tf('espace.formation.inscription_annulee_votre_place_est', 'Inscription annulée : votre place est libérée.'));
      void qc.invalidateQueries({ queryKey: ['academy-my-registrations'] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const pay = useMutation({
    mutationFn: (id: string) => clientFetch<PaymentStart>(`/api/academy/registrations/${id}/pay`, { method: 'POST' }),
    onSuccess: (r) => submitPaymentForm(r.form),
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const now = useNow();
  const items = q.data?.items ?? [];
  const upcoming = items.filter((r) => r.status !== 'cancelled' && (!r.session || new Date(r.session.endsAt).getTime() > now));
  const past = items.filter((r) => !upcoming.includes(r));

  return (
    <>
      <PageTitle
        title={tf('espace.formation.mes_formations', 'Mes formations')}
        subtitle={tf('espace.formation.vos_inscriptions_aux_formations', 'Vos inscriptions aux formations. Formation payante : réglée par carte sur Wisal, ou directement auprès de l’organisateur selon la formation.')}
        action={
          (orgs.data?.items.length ?? 0) > 0 ? (
            <Link href="/espace/academy/organisateur" className="inline-flex h-11 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-page">
              {tf('espace.formation.espace_organisateur', 'Espace organisateur')}</Link>
          ) : undefined
        }
      />
      <StaleNotice query={q} />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data ? (
        <p role="alert" className="text-sm text-danger">{tf('espace.formation.impossible_de_charger_vos_formations', 'Impossible de charger vos formations. Réessayez dans un instant.')}</p>
      ) : items.length === 0 ? (
        <EmptyState title={tf('espace.formation.aucune_inscription', 'Aucune inscription')} text={tf('espace.formation.parcourez_le_catalogue_implantologie', 'Parcourez le catalogue : implantologie, endodontie, hygiène, gestion du cabinet…')} action={<Link href="/academy" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">{tf('espace.formation.voir_les_formations', 'Voir les formations')}</Link>} />
      ) : (
        <div className="flex flex-col gap-8">
          <Section title={tf('espace.formation.a_venir', 'À venir')} items={upcoming} onCancel={(id) => cancel.mutate(id)} cancelling={cancel.isPending ? cancel.variables : undefined} onPay={(id) => pay.mutate(id)} paying={pay.isPending ? pay.variables : undefined} />
          {past.length > 0 && <Section title={tf('espace.formation.passees_et_annulees', 'Passées et annulées')} items={past} />}
        </div>
      )}
    </>
  );
}

function Section({ title, items, onCancel, cancelling, onPay, paying }: { title: string; items: MyRegistration[]; onCancel?: (id: string) => void; cancelling?: string | undefined; onPay?: (id: string) => void; paying?: string | undefined }) {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const REG_STATUS = dictionary.labels('statut.inscription_formation', REG_STATUS_DEFAULT);
  const now = useNow();
  if (!items.length) return null;
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold text-brand-ink">{title}</h2>
      <ul className="flex flex-col gap-3">
        {items.map((r) => {
          const st = REG_STATUS[r.status]!;
          const canCancel = onCancel && (r.status === 'confirmed' || r.status === 'waitlisted' || r.status === 'pending_payment') && (!r.session || new Date(r.session.startsAt).getTime() > now);
          return (
            <li key={r.id} className="flex flex-col gap-3 rounded-[var(--radius)] shadow-card bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <Link href={`/academy/${r.course.slug}`} className="font-semibold text-ink hover:underline">{r.course.title}</Link>
                <p className="text-xs text-subtle">{r.course.organizationName}</p>
                {r.session ? (
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-subtle">
                    <span className="inline-flex items-center gap-1"><CalendarBlank size={15} aria-hidden /> {formatSessionDates(r.session.startsAt, r.session.endsAt)}</span>
                    <span className="inline-flex items-center gap-1">{r.session.city ? <MapPin size={15} aria-hidden /> : <Video size={15} aria-hidden />} {r.session.city ?? tf('espace.formation.en_ligne', 'En ligne')}</span>
                    <span>{formatPriceMad(r.session.price)}</span>
                    {r.session.status === 'cancelled' && <span className="font-semibold text-danger">{tf('espace.formation.session_annulee', 'Session annulée')}</span>}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-subtle">{tf('espace.formation.e_learning_a_votre_rythme', 'E-learning, à votre rythme')}</p>
                )}
                {r.status === 'pending_payment' && r.paymentDueAt && (
                  <p className="mt-1 text-sm font-medium text-brand-ink">{tf('espace.formation.place_reservee_jusqu_au', 'Place réservée jusqu’au') + ' '}{new Date(r.paymentDueAt).toLocaleString('fr-MA', { dateStyle: 'long', timeStyle: 'short', timeZone: fuseauMaroc(new Date(r.paymentDueAt)) })}{' ' + tf('espace.formation.reglez_pour_confirmer', ': réglez pour confirmer.')}</p>
                )}
                {(r.session?.onlineUrl || r.elearningUrl) && (
                  <a href={(r.session?.onlineUrl ?? r.elearningUrl)!} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink hover:underline">
                    <LinkSimple size={15} aria-hidden /> {r.elearningUrl ? tf('espace.formation.ouvrir_la_formation', 'Ouvrir la formation') : tf('espace.formation.lien_de_la_classe_virtuelle', 'Lien de la classe virtuelle')}
                  </a>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
                {r.paidOnline && r.status !== 'cancelled' && <span className="text-xs text-subtle">{tf('espace.formation.payee_par_carte', 'Payée par carte')}</span>}
                {r.canPay && onPay && (
                  <Button size="sm" className="bg-brand font-semibold text-white" isPending={paying === r.id} onPress={() => onPay(r.id)}>
                    {tf('espace.formation.payer', 'Payer') + ' '}{formatPriceMad(r.priceMad)}
                  </Button>
                )}
                {canCancel && (
                  <Button size="sm" variant="ghost" isPending={cancelling === r.id} onPress={() => onCancel!(r.id)}>
                    {tf('espace.formation.annuler', 'Annuler')}</Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
