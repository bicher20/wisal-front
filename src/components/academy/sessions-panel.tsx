'use client';

import { Button, toast } from '@heroui/react';
import { CalendarBlank, CheckCircle, Hourglass, LinkSimple, MapPin, Users, Video } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { formatPriceMad, formatSessionDates, REG_STATUS as REG_STATUS_DEFAULT } from '@/lib/academy/format';
import type { CourseDetail, PublicSession } from '@/lib/academy/types';
import { ApiError, clientFetch } from '@/lib/api';
import { submitPaymentForm, type PaymentStart } from '@/lib/payments';
import { useMe } from '@/lib/session';
import { useDictionary } from '@/lib/content/use-dictionary';

const PAYMENT_NOTE = 'Inscription gratuite sur Wisal. Le règlement éventuel se fait directement auprès de l’organisateur, qui vous contacte après l’inscription.';
const CARD_NOTE = 'Formation payante : réglez en ligne par carte bancaire sur la page sécurisée du CMI. Votre place est réservée pendant le paiement ; l’inscription est confirmée dès l’accord de la banque.';

function utm() {
  const p = new URLSearchParams(window.location.search);
  return { utmSource: p.get('utm_source') ?? undefined, utmMedium: p.get('utm_medium') ?? undefined, utmCampaign: p.get('utm_campaign') ?? undefined, landingPage: window.location.pathname };
}

/**
 * Sessions et inscription. La page publique est mise en cache (version visiteur) ;
 * une fois connecté, on recharge la fiche personnalisée (statut d'inscription, liens d'accès).
 */
export function SessionsPanel({ initial }: { initial: CourseDetail }) {
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const REG_STATUS = dictionary.labels('statut.inscription_formation', REG_STATUS_DEFAULT);
  const { data: me, isPending: mePending } = useMe();
  const qc = useQueryClient();
  const key = ['academy-course', initial.slug];
  const personal = useQuery({ queryKey: key, enabled: !!me, queryFn: () => clientFetch<CourseDetail>(`/api/academy/courses/${initial.slug}`) });
  const course = personal.data ?? initial;
  const next = `/academy/${initial.slug}`;

  const register = useMutation({
    mutationFn: (sessionId: string | null) =>
      clientFetch<{ id: string; status: string; payment: PaymentStart | null }>(sessionId ? `/api/academy/sessions/${sessionId}/register` : `/api/academy/courses/${course.id}/enroll`, { body: { partnerConsent: false, source: utm() } }),
    onSuccess: (r) => {
      if (r.payment) {
        // Place réservée : direction la page de paiement de la banque
        toast('Place réservée : redirection vers le paiement sécurisé…');
        submitPaymentForm(r.payment.form);
        return;
      }
      toast.success(r.status === 'waitlisted' ? 'Vous êtes sur la liste d’attente : nous vous prévenons si une place se libère.' : 'Inscription confirmée. L’organisateur vous contacte.');
      void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: ['academy-my-registrations'] });
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Inscription impossible. Réessayez.'),
  });
  const pay = useMutation({
    mutationFn: (registrationId: string) => clientFetch<PaymentStart>(`/api/academy/registrations/${registrationId}/pay`, { method: 'POST' }),
    onSuccess: (r) => submitPaymentForm(r.form),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Paiement impossible. Réessayez.'),
  });
  const cancel = useMutation({
    mutationFn: (registrationId: string) => clientFetch(`/api/academy/registrations/${registrationId}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      toast('Inscription annulée.');
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Annulation impossible.'),
  });

  const signupLink = (
    <div className="flex flex-col gap-2">
      <Link href={`/inscription?suite=${encodeURIComponent(next)}`} className="flex h-11 items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-ink">
        Créer un compte pour s’inscrire
      </Link>
      <Link href={`/connexion?suite=${encodeURIComponent(next)}`} className="text-center text-sm font-semibold text-brand-ink hover:underline">
        Déjà inscrit sur Wisal ? Se connecter
      </Link>
    </div>
  );

  const paidOnline = (price: number | null | undefined) => !!course.cardPayment && !!price && price > 0;
  const note = (prices: (number | null | undefined)[]) => (prices.some((p) => paidOnline(p)) ? CARD_NOTE : PAYMENT_NOTE);
  const action = (s: PublicSession | null) => {
    const reg = s ? s.myRegistration : course.myRegistration;
    if (course.canManage) return <p className="text-sm text-subtle">Vous gérez cette formation.</p>;
    if (reg) {
      const st = REG_STATUS[reg.status] ?? { label: reg.status, tone: 'bg-page text-subtle' };
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>
            {reg.status === 'waitlisted' ? <Hourglass size={14} aria-hidden /> : <CheckCircle size={14} weight="fill" aria-hidden />}
            {reg.status === 'waitlisted' ? 'Vous êtes sur la liste d’attente' : reg.status === 'pending_payment' ? 'Place réservée, en attente de paiement' : `Inscription ${st.label.toLowerCase()}`}
          </span>
          {reg.status === 'pending_payment' && (
            <Button size="sm" className="bg-brand font-semibold text-white" isPending={pay.isPending && pay.variables === reg.id} onPress={() => pay.mutate(reg.id)}>
              Payer par carte
            </Button>
          )}
          {(reg.status === 'confirmed' || reg.status === 'waitlisted' || reg.status === 'pending_payment') && (
            <Button size="sm" variant="ghost" isPending={cancel.isPending && cancel.variables === reg.id} onPress={() => cancel.mutate(reg.id)}>
              Annuler mon inscription
            </Button>
          )}
        </div>
      );
    }
    if (s && !s.registrationOpen) return <p className="text-sm font-medium text-subtle">{s.status === 'cancelled' ? 'Session annulée' : 'Inscriptions closes'}</p>;
    if (mePending) return <div className="h-11 w-40 animate-pulse rounded-xl bg-page" />;
    if (!me) return signupLink;
    return (
      <Button isPending={register.isPending && register.variables === (s?.id ?? null)} onPress={() => register.mutate(s?.id ?? null)} className={`h-11 font-semibold ${s?.full ? '' : 'bg-brand text-white'}`} variant={s?.full ? 'outline' : 'primary'}>
        {s?.full ? 'Rejoindre la liste d’attente' : paidOnline(s ? s.price : course.elearningPrice) ? 'S’inscrire et payer' : course.format === 'elearning' ? 'Accéder à la formation' : 'S’inscrire'}
      </Button>
    );
  };

  if (course.format === 'elearning') {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-bold text-ink">E-learning, à votre rythme</h2>
        <p className="font-display text-3xl font-bold text-ink">{formatPriceMad(course.elearningPrice)}</p>
        {action(null)}
        {course.elearningUrl && (
          <a href={course.elearningUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink hover:underline">
            <LinkSimple size={16} aria-hidden /> Ouvrir la formation
          </a>
        )}
        <p className="text-xs text-subtle-2">{note([course.elearningPrice])}</p>
      </div>
    );
  }

  const upcoming = course.sessions;
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold text-ink">{upcoming.length > 1 ? `${upcoming.length} sessions à venir` : 'Prochaine session'}</h2>
      {upcoming.length === 0 ? (
        <p className="text-sm text-subtle">Aucune session programmée pour le moment.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {upcoming.map((s) => (
            <li key={s.id} className={`flex flex-col gap-3 rounded-xl border p-4 ${s.status === 'cancelled' ? 'border-line opacity-70' : 'border-line'}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1 text-sm">
                  <span className="flex items-center gap-1.5 font-semibold text-ink"><CalendarBlank size={16} aria-hidden /> {formatSessionDates(s.startsAt, s.endsAt)}</span>
                  <span className="flex items-center gap-1.5 text-subtle">
                    {s.city ? <MapPin size={16} aria-hidden /> : <Video size={16} aria-hidden />}
                    {s.city ? `${s.city}${s.venue ? `, ${s.venue}` : ''}` : 'En ligne, en direct'}
                  </span>
                  {s.capacity !== null && s.status === 'scheduled' && (
                    <span className={`flex items-center gap-1.5 ${s.full ? 'text-danger' : s.seatsLeft !== null && s.seatsLeft <= 3 ? 'text-brand-ink' : 'text-subtle'}`}>
                      <Users size={16} aria-hidden /> {s.full ? 'Complet — liste d’attente ouverte' : `${s.seatsLeft} place${s.seatsLeft === 1 ? '' : 's'} restante${s.seatsLeft === 1 ? '' : 's'}`}
                    </span>
                  )}
                  {s.status === 'cancelled' && <span className="font-semibold text-danger">Annulée{s.cancelReason ? ` : ${s.cancelReason}` : ''}</span>}
                </div>
                <p className="font-display text-xl font-bold text-ink">{formatPriceMad(s.price)}</p>
              </div>
              {action(s)}
              {s.onlineUrl && (
                <a href={s.onlineUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink hover:underline">
                  <LinkSimple size={16} aria-hidden /> Lien de la classe virtuelle
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-subtle-2">{note(upcoming.map((s) => s.price))}</p>
    </div>
  );
}
