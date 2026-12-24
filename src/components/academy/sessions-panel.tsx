'use client';

import { PaymentHelp } from '@/components/whatsapp/payment-help';
import { Button, toast } from '@heroui/react';
import { CalendarBlank, CheckCircle, Hourglass, LinkSimple, MapPin, Users, Video } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { formatPriceMad, formatSessionDates, REG_STATUS as REG_STATUS_DEFAULT } from '@/lib/academy/format';
import type { CourseDetail, PublicSession } from '@/lib/academy/types';
import { ApiError, clientFetch } from '@/lib/api';
import { submitPaymentForm, type PaymentStart } from '@/lib/payments';
import { mustReread, useContactNotice } from '@/lib/consents';
import { SITE } from '@/lib/seo/site';
import { Unavailable } from '@/components/unavailable';
import { useMe } from '@/lib/session';
import { useDictionary } from '@/lib/content/use-dictionary';


function utm() {
  const p = new URLSearchParams(window.location.search);
  return { utmSource: p.get('utm_source') ?? undefined, utmMedium: p.get('utm_medium') ?? undefined, utmCampaign: p.get('utm_campaign') ?? undefined, landingPage: window.location.pathname };
}

/**
 * Sessions et inscription. La page publique est mise en cache (version visiteur) ;
 * une fois connecté, on recharge la fiche personnalisée (statut d'inscription, liens d'accès).
 */
export function SessionsPanel({ initial }: { initial: CourseDetail }) {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const REG_STATUS = dictionary.labels('statut.inscription_formation', REG_STATUS_DEFAULT);
  const { data: me, isPending: mePending, refetch: rereadMe, unreadable: noAccount } = useMe();
  const qc = useQueryClient();
  const key = ['academy-course', initial.slug];
  const personal = useQuery({ queryKey: key, enabled: !!me, queryFn: () => clientFetch<CourseDetail>(`/api/academy/courses/${initial.slug}`) });
  const course = personal.data ?? initial;
  const next = `/academy/${initial.slug}`;

  const canRegister = !!me && !course.canManage && (course.format === 'elearning' ? !course.myRegistration : course.sessions.some((s) => s.registrationOpen && !s.myRegistration));
  const notice = useContactNotice(course.id, canRegister);
  const [reread, setReread] = useState<{ message: string } | null>(null);
  // Texte du site, sans version : seulement si l'API n'a pas encore cette route (404), et n'a donc jamais rien demandé à relire.
  // Toute autre erreur : pas d'inscription sans preuve de ce qui a été lu (V5)
  const noRoute = notice.error instanceof ApiError && notice.error.status === 404 && !reread;
  const unreadable = canRegister && notice.isError && !noRoute;
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!reread) return;
    alert.current?.scrollIntoView({ block: 'center' });
    alert.current?.focus({ preventScroll: true });
  }, [reread]);

  const register = useMutation({
    mutationFn: (sessionId: string | null) =>
      clientFetch<{ id: string; status: string; payment: PaymentStart | null }>(sessionId ? `/api/academy/sessions/${sessionId}/register` : `/api/academy/courses/${course.id}/enroll`, { body: { ...(notice.data ? { contactNoticeVersion: notice.data.version } : {}), source: utm() } }),
    onSuccess: (r) => {
      if (r.payment) {
        // Place réservée : direction la page de paiement de la banque
        toast(tf('site.formation.place_reservee_redirection_vers_le', 'Place réservée : redirection vers le paiement sécurisé…'));
        submitPaymentForm(r.payment.form);
        return;
      }
      toast.success(r.status === 'waitlisted' ? tf('site.formation.vous_etes_sur_la_liste_d_attente_nous', 'Vous êtes sur la liste d’attente : nous vous prévenons si une place se libère.') : tf('site.formation.inscription_confirmee_l_organisateur', 'Inscription confirmée. L’organisateur vous contacte.'));
      void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: ['academy-my-registrations'] });
    },
    onError: (e) => {
      // Texte ou organisme changé : aucune place n'est prise, la personne relit puis recommence
      if (mustReread(e)) return notice.refetch().then(() => setReread({ message: e.message }));
      toast.danger(e instanceof ApiError ? e.message : tf('site.formation.inscription_impossible_reessayez', 'Inscription impossible. Réessayez.'));
      return undefined;
    },
  });
  const pay = useMutation({
    mutationFn: (registrationId: string) => clientFetch<PaymentStart>(`/api/academy/registrations/${registrationId}/pay`, { method: 'POST' }),
    onSuccess: (r) => submitPaymentForm(r.form),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tf('site.formation.paiement_impossible_reessayez', 'Paiement impossible. Réessayez.')),
  });
  const cancel = useMutation({
    mutationFn: (registrationId: string) => clientFetch(`/api/academy/registrations/${registrationId}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      toast(tf('site.formation.inscription_annulee', 'Inscription annulée.'));
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tf('site.formation.annulation_impossible', 'Annulation impossible.')),
  });

  const signupLink = (
    <div className="flex flex-col gap-2">
      <Link href={`/inscription?suite=${encodeURIComponent(next)}`} className="flex h-11 items-center justify-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">
        {tf('site.formation.creer_un_compte_pour_s_inscrire', 'Créer un compte pour s’inscrire')}</Link>
      <Link href={`/connexion?suite=${encodeURIComponent(next)}`} className="text-center text-sm font-semibold text-brand-ink hover:underline">
        {tf('site.formation.deja_inscrit_sur_wisal_se_connecter', 'Déjà inscrit sur Wisal ? Se connecter')}</Link>
    </div>
  );

  const paidOnline = (price: number | null | undefined) => !!course.cardPayment && !!price && price > 0;
  const note = (prices: (number | null | undefined)[]) => (prices.some((p) => paidOnline(p)) ? tf('site.formation.note_paiement_carte', 'Formation payante : réglez en ligne par carte bancaire sur la page sécurisée du CMI. Votre place est réservée pendant le paiement ; l’inscription est confirmée dès l’accord de la banque.') : tf('site.formation.note_paiement_organisateur', 'Inscription gratuite sur Wisal. Le règlement éventuel se fait directement auprès de l’organisateur, qui vous contacte après l’inscription.'));
  /** Avant de valider (A03-4) : à qui vont les coordonnées, et quand. Affiché une fois, s'il reste une inscription possible. */
  const organisme = course.organization.name ?? SITE.name;
  const sharing = noAccount ? <Unavailable onRetry={() => void rereadMe()} /> : canRegister && (notice.isPending ? <div aria-busy className="h-16 animate-pulse rounded-xl bg-page" /> : unreadable ? (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl bg-danger/5 p-3 text-sm text-danger">
      <p>{tf('site.formation.texte_indisponible', 'Le texte à lire avant l’inscription n’a pas pu être chargé. L’inscription est possible dès qu’il s’affiche.')}</p>
      <Button variant="outline" className="h-11" isPending={notice.isFetching} onPress={() => void notice.refetch()}>{tf('site.commun.recharger', 'Recharger')}</Button>
    </div>
  ) : (
    <div className="flex flex-col gap-1 text-sm text-subtle">
      {reread && <p ref={alert} tabIndex={-1} role="alert" className="rounded-xl bg-danger/5 p-3 text-danger">{reread.message} {tf('site.formation.pas_encore_inscrit', 'Vous n’êtes pas encore inscrit : relisez le texte ci-dessous, puis recommencez.')}</p>}
      {/* Texte de l'API affiché tel quel : c'est lui, et sa version, que l'inscription prouve */}
      {notice.data ? <p>{notice.data.text}</p> : <>
      <p>{tf('site.formation.partage_coordonnees', 'En vous inscrivant, vos nom, e-mail et téléphone sont transmis à {organisme}, pour gérer votre participation à cette formation. {organisme} voit seulement votre nom tant que votre inscription n’est pas confirmée.', { organisme })}</p>
      <p>{tf('site.formation.partage_coordonnees_publicite', '{organisme} ne peut pas s’en servir pour de la publicité sans votre accord séparé.', { organisme })}</p>
      </>}
    </div>
  ));
  const action = (s: PublicSession | null) => {
    const reg = s ? s.myRegistration : course.myRegistration;
    if (course.canManage) return <p className="text-sm text-subtle">{tf('site.formation.vous_gerez_cette_formation', 'Vous gérez cette formation.')}</p>;
    if (reg) {
      const st = REG_STATUS[reg.status] ?? { label: reg.status, tone: 'bg-page text-subtle' };
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>
            {reg.status === 'waitlisted' ? <Hourglass size={14} aria-hidden /> : <CheckCircle size={14} weight="fill" aria-hidden />}
            {reg.status === 'waitlisted' ? tf('site.formation.vous_etes_sur_la_liste_d_attente', 'Vous êtes sur la liste d’attente') : reg.status === 'pending_payment' ? tf('site.formation.place_reservee_en_attente_de_paiement', 'Place réservée, en attente de paiement') : tf('site.formation.inscription_statut', 'Inscription {statut}', { statut: st.label.toLowerCase() })}
          </span>
          {reg.status === 'pending_payment' && (
            <Button size="sm" className="bg-brand font-semibold text-white" isPending={pay.isPending && pay.variables === reg.id} onPress={() => pay.mutate(reg.id)}>
              {tf('site.formation.payer_par_carte', 'Payer par carte')}</Button>
          )}
          {(reg.status === 'confirmed' || reg.status === 'waitlisted' || reg.status === 'pending_payment') && (
            <Button size="sm" variant="ghost" isPending={cancel.isPending && cancel.variables === reg.id} onPress={() => cancel.mutate(reg.id)}>
              {tf('site.formation.annuler_mon_inscription', 'Annuler mon inscription')}</Button>
          )}
        </div>
      );
    }
    if (s && !s.registrationOpen) return <p className="text-sm font-medium text-subtle">{s.status === 'cancelled' ? tf('site.formation.session_annulee', 'Session annulée') : tf('site.formation.inscriptions_closes', 'Inscriptions closes')}</p>;
    if (mePending) return <div className="h-11 w-40 animate-pulse rounded-xl bg-page" />;
    if (noAccount) return null;
    if (!me) return signupLink;
    return (
      <Button isDisabled={notice.isPending || notice.isFetching || unreadable} isPending={register.isPending && register.variables === (s?.id ?? null)} onPress={() => register.mutate(s?.id ?? null)} className={`h-11 font-semibold ${s?.full ? '' : 'bg-brand text-white'}`} variant={s?.full ? 'outline' : 'primary'}>
        {s?.full ? tf('site.formation.rejoindre_la_liste_d_attente', 'Rejoindre la liste d’attente') : paidOnline(s ? s.price : course.elearningPrice) ? tf('site.formation.s_inscrire_et_payer', 'S’inscrire et payer') : course.format === 'elearning' ? tf('site.formation.acceder_a_la_formation', 'Accéder à la formation') : tf('site.formation.s_inscrire', 'S’inscrire')}
      </Button>
    );
  };

  if (course.format === 'elearning') {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-bold text-brand-ink">{tf('site.formation.e_learning_a_votre_rythme', 'E-learning, à votre rythme')}</h2>
        <p className="font-display text-3xl font-bold text-ink">{formatPriceMad(course.elearningPrice)}</p>
        {sharing}
        {action(null)}
        {course.elearningUrl && (
          <a href={course.elearningUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink hover:underline">
            <LinkSimple size={16} aria-hidden />{' ' + tf('site.formation.ouvrir_la_formation', 'Ouvrir la formation')}</a>
        )}
        <p className="text-xs text-subtle-2">{note([course.elearningPrice])}</p>
      </div>
    );
  }

  const upcoming = course.sessions;
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold text-brand-ink">{upcoming.length > 1 ? tf('site.formation.length_sessions_a_venir', '{length} sessions à venir', { length: upcoming.length }) : tf('site.formation.prochaine_session', 'Prochaine session')}</h2>
      {sharing}
      {upcoming.length === 0 ? (
        <p className="text-sm text-subtle">{tf('site.formation.aucune_session_programmee_pour_le_moment', 'Aucune session programmée pour le moment.')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {upcoming.map((s) => (
            <li key={s.id} className={`flex flex-col gap-3 rounded-xl border p-4 ${s.status === 'cancelled' ? 'border-line opacity-70' : 'border-line'}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1 text-sm">
                  <span className="flex items-center gap-1.5 font-semibold text-ink"><CalendarBlank size={16} aria-hidden /> {formatSessionDates(s.startsAt, s.endsAt)}</span>
                  <span className="flex items-center gap-1.5 text-subtle">
                    {s.city ? <MapPin size={16} aria-hidden /> : <Video size={16} aria-hidden />}
                    {s.city ? `${s.city}${s.venue ? `, ${s.venue}` : ''}` : tf('site.formation.en_ligne_en_direct', 'En ligne, en direct')}
                  </span>
                  {s.capacity !== null && s.status === 'scheduled' && (
                    <span className={`flex items-center gap-1.5 ${s.full ? 'text-danger' : s.seatsLeft !== null && s.seatsLeft <= 3 ? 'text-brand-ink' : 'text-subtle'}`}>
                      <Users size={16} aria-hidden /> {s.full ? tf('site.formation.complet_liste_d_attente_ouverte', 'Complet — liste d’attente ouverte') : (s.seatsLeft !== 1 ? tf('site.formation.places_restantes_n', '{n} places restantes', { n: s.seatsLeft ?? 0 }) : tf('site.formation.places_restantes_1', '{n} place restante', { n: s.seatsLeft ?? 0 }))}
                    </span>
                  )}
                  {s.status === 'cancelled' && <span className="font-semibold text-danger">{tf('site.formation.annulee', 'Annulée')}{s.cancelReason ? ` : ${s.cancelReason}` : ''}</span>}
                </div>
                <p className="font-display text-xl font-bold text-ink">{formatPriceMad(s.price)}</p>
              </div>
              {action(s)}
              {s.onlineUrl && (
                <a href={s.onlineUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink hover:underline">
                  <LinkSimple size={16} aria-hidden />{' ' + tf('site.formation.lien_de_la_classe_virtuelle', 'Lien de la classe virtuelle')}</a>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-subtle-2">{note(upcoming.map((s) => s.price))}</p>
      {/* Formation payante : virement sur demande et aide au paiement par WhatsApp (21/12/2026) */}
      {upcoming.some((s) => paidOnline(s.price)) && <PaymentHelp subject={tf('site.formation.objet_paiement', 'la formation « {titre} »', { titre: course.title })} />}
    </div>
  );
}
