'use client';

import { Button, Description, Disclosure, Input, TextArea, TextField, toast } from '@heroui/react';
import { enregistre, Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { ArrowLeft, CalendarPlus, DownloadSimple, Eye, MapPin, Users, Video } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { CourseForm, type CoursePayload } from '@/components/academy/course-form';
import { DeleteControl, type Blocker } from '@/components/account/my-ads';
import { useAcademyMeta } from '@/lib/academy/client';
import { COURSE_STATUS as COURSE_STATUS_DEFAULT, formatPriceMad, formatSessionDates, fromLocalInput, REG_STATUS as REG_STATUS_DEFAULT } from '@/lib/academy/format';
import type { CourseWithSessions, ManagedSession, Registrant } from '@/lib/academy/types';
import { LoadFailure } from '@/components/load-failure';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { env } from '@/lib/env';
import { useNow } from '@/lib/academy/use-now';
import { useDictionary } from '@/lib/content/use-dictionary';

export default function ManageCourse() {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const COURSE_STATUS = dictionary.labels('statut.formation', COURSE_STATUS_DEFAULT);
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const meta = useAcademyMeta();
  const key = ['academy-managed', id];
  const q = useQuery({ queryKey: key, queryFn: () => clientFetch<CourseWithSessions>(`/api/academy/manage/courses/${id}`) });
  // Suppression définitive : formation d'un organisme sans inscription ni paiement (renseigné par la liste)
  const list = useQuery({ queryKey: ['academy-my-courses'], queryFn: () => clientFetch<{ items: { id: string; organizationId: string | null; deletable: boolean; blockers: Blocker[] }[] }>('/api/academy/manage/courses') });
  const mine = list.data?.items.find((x) => x.id === id && x.organizationId);
  const router = useRouter();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: key });
    void qc.invalidateQueries({ queryKey: ['academy-my-courses'] });
  };
  const update = useMutation({
    mutationFn: (p: CoursePayload) => clientFetch(`/api/academy/manage/courses/${id}`, { method: 'PATCH', body: p }),
    onSuccess: () => {
      toast.success(tf('espace.formation.formation_enregistree', 'Formation enregistrée.'));
      refresh();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const action = useMutation({
    mutationFn: (a: 'submit' | 'archive') => clientFetch<{ status: string }>(`/api/academy/manage/courses/${id}/${a}`, { method: 'POST' }),
    onSuccess: (r) => {
      toast.success(r.status === 'published' ? tf('espace.formation.formation_publiee', 'Formation publiée.') : r.status === 'pending_review' ? tf('espace.formation.envoyee_a_l_equipe_wisal_pour', 'Envoyée à l’équipe Wisal pour vérification.') : tf('espace.formation.formation_archivee', 'Formation archivée.'));
      refresh();
    },
    onError: (e) => {
      if (!(e instanceof ApiError && e.code === 'COURSE_HAS_ATTENDEES')) toast.danger(errorMessage(e));
    },
  });

  // Archivage refusé : des inscrits à une session à venir. Consigne à suivre, donc gardée à l'écran (pas un toast)
  const attendees = action.error instanceof ApiError && action.error.code === 'COURSE_HAS_ATTENDEES' ? action.error.message : null;

  if (q.isPending || !meta.data) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!q.data) return <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{tf('espace.formation.formation_introuvable', 'Formation introuvable.')}</LoadFailure>;
  const c = q.data;
  const st = COURSE_STATUS[c.status]!;
  const canSubmit = c.status === 'draft' || c.status === 'rejected';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link href="/espace/academy/organisateur" className="inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
          <ArrowLeft size={16} aria-hidden />{' ' + tf('espace.formation.mes_formations', 'Mes formations')}</Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-brand-ink sm:text-3xl">{c.title}</h1>
            <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/academy/${c.slug}`} target="_blank" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-sm font-semibold text-ink hover:bg-page">
              <Eye size={16} aria-hidden /> {c.status === 'published' ? tf('espace.formation.voir_la_page', 'Voir la page') : tf('espace.formation.apercu', 'Aperçu')}
            </Link>
            {canSubmit && (
              <Button isPending={action.isPending && action.variables === 'submit'} onPress={() => action.mutate('submit')} className="h-10 bg-brand font-semibold text-white">
                {c.organizationId ? tf('espace.formation.envoyer_en_verification', 'Envoyer en vérification') : tf('espace.formation.publier', 'Publier')}
              </Button>
            )}
            {c.status !== 'archived' && (
              <Button variant="ghost" isPending={action.isPending && action.variables === 'archive'} onPress={() => action.mutate('archive')} className="h-10">
                {tf('espace.formation.archiver', 'Archiver')}</Button>
            )}
            {mine && (
              <DeleteControl
                url={`/api/academy/manage/courses/${id}`}
                deletable={mine.deletable}
                blockers={mine.blockers}
                archived={c.status === 'archived'}
                onArchive={() => action.mutate('archive')}
                archivePending={action.isPending && action.variables === 'archive'}
                what="cette formation"
                onDeleted={() => {
                  void qc.invalidateQueries({ queryKey: ['academy-my-courses'] });
                  router.push('/espace/academy/organisateur');
                }}
              />
            )}
          </div>
        </div>
        {attendees && (
          <div role="alert" className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-ink">
            <p>{attendees}</p>
            <a href="#sessions" className="mt-1 inline-block font-semibold text-brand-ink hover:underline">{tf('espace.formation.voir_les_sessions_a_annuler', 'Voir les sessions à annuler')}</a>
          </div>
        )}
        {c.status === 'rejected' && c.rejectionReason && (
          <p className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-ink">
            <strong>{tf('espace.formation.a_corriger', 'À corriger :')}</strong> {c.rejectionReason}
          </p>
        )}
        {c.status === 'pending_review' && <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">{tf('espace.formation.l_equipe_wisal_verifie_votre_formation', 'L’équipe Wisal vérifie votre formation, généralement sous 1 jour ouvré. Vous pouvez encore ajouter des sessions.')}</p>}
      </div>

      {c.format === 'elearning' ? (
        <section className="rounded-[var(--radius)] shadow-card bg-card p-5">
          <h2 className="text-lg font-bold text-brand-ink">{tf('espace.formation.e_learning', 'E-learning')}</h2>
          <p className="mt-1 text-sm text-subtle">
            {c.elearningEnrolled}{' '}{c.elearningEnrolled > 1 ? tf('espace.formation.inscrit_pluriel', 'inscrits') : tf('espace.formation.inscrit', 'inscrit')} · {formatPriceMad(c.elearningPrice)}
          </p>
        </section>
      ) : (
        <Sessions
          course={c}
          onChange={() => {
            // Session annulée : l'avertissement d'archivage n'a plus lieu d'être
            if (attendees) action.reset();
            refresh();
          }}
        />
      )}

      <Disclosure>
        <Disclosure.Heading>
          <Button slot="trigger" variant="outline" className="h-11 w-full justify-between bg-card font-semibold">
            {tf('espace.formation.modifier_la_description', 'Modifier la description')}<Disclosure.Indicator />
          </Button>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body className="mt-3 rounded-[var(--radius)] shadow-card bg-card p-5">
            {c.status === 'published' && <p className="mb-4 rounded-xl bg-page p-3 text-sm text-subtle">{tf('espace.formation.la_formation_reste_en_ligne_pendant_vos', 'La formation reste en ligne pendant vos modifications.')}</p>}
            <CourseForm meta={meta.data} initial={c} submitLabel={tf('espace.formation.enregistrer_les_modifications', 'Enregistrer les modifications')} pending={update.isPending} error={update.error} onSubmit={(p) => update.mutate(p)} />
          </Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    </div>
  );
}

function Sessions({ course, onChange }: { course: CourseWithSessions; onChange: () => void }) {
  const { t: tf } = useDictionary();
  const [adding, setAdding] = useState(course.sessions.length === 0);
  const now = useNow();
  const upcoming = course.sessions.filter((s) => new Date(s.endsAt).getTime() > now);
  const past = course.sessions.filter((s) => !upcoming.includes(s));
  return (
    <section id="sessions" className="flex scroll-mt-24 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-brand-ink">{tf('espace.formation.sessions', 'Sessions')}</h2>
        {!adding && (
          <Button variant="outline" onPress={() => setAdding(true)} className="h-10 bg-card font-semibold">
            <CalendarPlus size={18} aria-hidden />{' ' + tf('espace.formation.ajouter_une_session', 'Ajouter une session')}</Button>
        )}
      </div>
      {adding && (
        <NewSession
          course={course}
          onDone={() => {
            setAdding(false);
            onChange();
          }}
          onCancel={course.sessions.length ? () => setAdding(false) : undefined}
        />
      )}
      {upcoming.length === 0 && !adding && <p className="rounded-xl bg-card p-4 text-sm text-subtle">{tf('espace.formation.aucune_session_a_venir', 'Aucune session à venir.')}</p>}
      {upcoming.map((s) => (
        <SessionCard key={s.id} session={s} onChange={onChange} />
      ))}
      {past.length > 0 && (
        <details className="rounded-[var(--radius)] shadow-card bg-card p-4">
          <summary className="cursor-pointer text-sm font-semibold text-ink">{tf('espace.formation.sessions_passees', 'Sessions passées (')}{past.length})</summary>
          <div className="mt-3 flex flex-col gap-3">
            {past.map((s) => (
              <SessionCard key={s.id} session={s} onChange={onChange} />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}

function NewSession({ course, onDone, onCancel }: { course: CourseWithSessions; onDone: () => void; onCancel?: (() => void) | undefined }) {
  const { t: tf } = useDictionary();
  const online = course.format === 'live_online';
  const create = useMutation({
    mutationFn: (b: Record<string, unknown>) => clientFetch(`/api/academy/manage/courses/${course.id}/sessions`, { body: b }),
    onSuccess: () => {
      toast.success(tf('espace.formation.session_ajoutee', 'Session ajoutée.'));
      onDone();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const errors = useMemo(() => fieldErrors(create.error), [create.error]);
  const num = (v: FormDataEntryValue | null) => (String(v ?? '').trim() === '' ? null : Number.parseInt(String(v), 10));
  const txt = (v: FormDataEntryValue | null) => (String(v ?? '').trim() === '' ? null : String(v).trim());
  return (
    <Form
      saisie={{ nom: 'session', pour: course.id }}
      validationErrors={errors}
      className="grid gap-4 rounded-[var(--radius)] shadow-card bg-card p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        create.mutate({
          startsAt: fromLocalInput(String(f.get('startsAt'))),
          endsAt: fromLocalInput(String(f.get('endsAt'))),
          city: online ? null : txt(f.get('city')),
          venue: online ? null : txt(f.get('venue')),
          onlineUrl: online ? txt(f.get('onlineUrl')) : null,
          capacity: num(f.get('capacity')),
          price: num(f.get('price')) ?? 0,
          registrationDeadline: fromLocalInput(String(f.get('registrationDeadline') ?? '')),
        });
      }}
    >
      <p className="text-sm font-semibold text-ink sm:col-span-2">{tf('espace.formation.nouvelle_session_heure_du_maroc', 'Nouvelle session (heure du Maroc)')}</p>
      <TextField name="startsAt" type="datetime-local" isRequired>
        <Label>{tf('espace.formation.debut', 'Début')}</Label>
        <Input />
        <FieldError />
      </TextField>
      <TextField name="endsAt" type="datetime-local" isRequired>
        <Label>{tf('espace.formation.fin', 'Fin')}</Label>
        <Input />
        <FieldError />
      </TextField>
      {online ? (
        <TextField name="onlineUrl" type="url" className="sm:col-span-2">
          <Label>{tf('espace.formation.lien_de_la_classe_virtuelle', 'Lien de la classe virtuelle')}</Label>
          <Input placeholder={tf('espace.formation.https', 'https://…')} />
          <Description>{tf('espace.formation.communique_aux_seuls_inscrits_confirmes', 'Communiqué aux seuls inscrits confirmés (page, espace et rappels).')}</Description>
          <FieldError />
        </TextField>
      ) : (
        <>
          <TextField name="city" isRequired>
            <Label>{tf('espace.formation.ville', 'Ville')}</Label>
            <Input placeholder={tf('espace.formation.casablanca', 'Casablanca')} />
            <FieldError />
          </TextField>
          <TextField name="venue">
            <Label>{tf('espace.formation.lieu', 'Lieu')}</Label>
            <Input placeholder={tf('espace.formation.nom_et_adresse_du_lieu', 'Nom et adresse du lieu')} />
            <FieldError />
          </TextField>
        </>
      )}
      <TextField name="capacity" type="number">
        <Label>{tf('espace.formation.places', 'Places')}</Label>
        <Input inputMode="numeric" min={1} placeholder={tf('espace.formation.illimite_si_vide', 'Illimité si vide')} />
        <Description>{tf('espace.formation.au_dela_liste_d_attente_automatique', 'Au-delà, liste d’attente automatique.')}</Description>
        <FieldError />
      </TextField>
      <TextField name="price" type="number" isRequired>
        <Label>{tf('espace.formation.tarif_mad', 'Tarif (MAD)')}</Label>
        <Input inputMode="numeric" min={0} placeholder={tf('espace.formation.0_si_gratuit', '0 si gratuit')} />
        <Description>{tf('espace.formation.regle_directement_aupres_de_vous', 'Réglé directement auprès de vous.')}</Description>
        <FieldError />
      </TextField>
      <TextField name="registrationDeadline" type="datetime-local">
        <Label>{tf('espace.formation.cloture_des_inscriptions_facultatif', 'Clôture des inscriptions (facultatif)')}</Label>
        <Input />
        <FieldError />
      </TextField>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" isPending={create.isPending} className="bg-brand font-semibold text-white">{tf('espace.formation.ajouter_la_session', 'Ajouter la session')}</Button>
        {onCancel && (
          <Button variant="secondary" onPress={onCancel}>
            {tf('espace.formation.annuler', 'Annuler')}</Button>
        )}
      </div>
    </Form>
  );
}

function SessionCard({ session: s, onChange }: { session: ManagedSession; onChange: () => void }) {
  const { t: tf } = useDictionary();
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const REG_STATUS = dictionary.labels('statut.inscription_formation', REG_STATUS_DEFAULT);
  const [open, setOpen] = useState(false);
  const [capacity, setCapacity] = useState(s.capacity?.toString() ?? '');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const qc = useQueryClient();
  const regsKey = ['academy-registrants', s.id];
  const regs = useQuery({ queryKey: regsKey, enabled: open, queryFn: () => clientFetch<{ items: Registrant[] }>(`/api/academy/manage/sessions/${s.id}/registrations`) });
  const after = () => {
    void qc.invalidateQueries({ queryKey: regsKey });
    onChange();
  };
  const saveCapacity = useMutation({
    mutationFn: () => clientFetch(`/api/academy/manage/sessions/${s.id}`, { method: 'PATCH', body: { capacity: capacity.trim() === '' ? null : Number.parseInt(capacity, 10) } }),
    onSuccess: () => {
      toast.success(tf('espace.formation.capacite_mise_a_jour', 'Capacité mise à jour.'));
      after();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const cancel = useMutation({
    mutationFn: () => clientFetch(`/api/academy/manage/sessions/${s.id}/cancel`, { body: { reason: cancelReason } }),
    onSuccess: () => {
      toast.success(tf('espace.formation.session_annulee_les_inscrits_sont', 'Session annulée : les inscrits sont prévenus par email.'));
      after();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const setStatus = useMutation({
    mutationFn: (v: { id: string; status: string }) => clientFetch(`/api/academy/manage/registrations/${v.id}/status`, { body: { status: v.status } }),
    onSuccess: after,
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const now = useNow();
  const started = new Date(s.startsAt).getTime() <= now;
  const cancelled = s.status === 'cancelled';

  return (
    <article className={`rounded-[var(--radius)] shadow-card bg-card p-4 ${cancelled ? 'opacity-75' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1 text-sm">
          <p className="font-semibold text-ink">{formatSessionDates(s.startsAt, s.endsAt)}</p>
          <p className="flex items-center gap-1.5 text-subtle">
            {s.city ? <MapPin size={15} aria-hidden /> : <Video size={15} aria-hidden />} {s.city ? `${s.city}${s.venue ? `, ${s.venue}` : ''}` : tf('espace.formation.en_ligne', 'En ligne')} · {formatPriceMad(s.price)}
          </p>
          <p className="flex items-center gap-1.5 text-subtle">
            <Users size={15} aria-hidden /> {s.seatsTaken}
            {s.capacity !== null ? ` / ${s.capacity}` : ''}{' '}{s.seatsTaken > 1 ? tf('espace.formation.confirme_pluriel', 'confirmés') : tf('espace.formation.confirme', 'confirmé')}
            {s.waitlisted ? tf('espace.formation.waitlisted_en_attente', ' · {waitlisted} en attente', { waitlisted: s.waitlisted }) : ''}
          </p>
          {cancelled && <p className="font-semibold text-danger">{tf('espace.formation.annulee', 'Annulée')}{s.cancelReason ? ` : ${s.cancelReason}` : ''}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onPress={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? tf('espace.formation.masquer_les_inscrits', 'Masquer les inscrits') : tf('espace.formation.voir_les_inscrits', 'Voir les inscrits')}
          </Button>
          <a href={`${env.NEXT_PUBLIC_API_URL}/api/academy/manage/sessions/${s.id}/registrations.csv`} className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-3 text-sm font-semibold text-ink hover:bg-page">
            <DownloadSimple size={15} aria-hidden />{' ' + tf('espace.formation.csv', 'CSV')}</a>
        </div>
      </div>

      {open && (
        <div className="mt-4 flex flex-col gap-4 border-t border-line pt-4">
          {regs.isPending ? (
            <div className="h-20 animate-pulse rounded-xl bg-page" />
          ) : regs.data?.items.length ? (
            <ul className="divide-y divide-line">
              {regs.data.items.map((r) => {
                const st = REG_STATUS[r.status]!;
                return (
                  <li key={r.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 text-sm">
                      <p className="font-semibold text-ink">
                        {r.firstName} {r.lastName}
                      </p>
                      <p className="text-subtle">
                        {r.email ? <a href={`mailto:${r.email}`} className="hover:underline">{r.email}</a> : tf('espace.formation.coordonnees_apres_confirmation', 'Coordonnées visibles une fois l’inscription confirmée.')}
                        {r.phone ? (
                          <>
                            {' · '}
                            <a href={`tel:${r.phone}`} className="hover:underline">{r.phone}</a>
                          </>
                        ) : null}
                      </p>
                      {r.message && <p className="mt-1 text-subtle">« {r.message} »</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
                      {r.status === 'waitlisted' && !cancelled && (
                        <Button size="sm" variant="outline" isPending={setStatus.isPending && setStatus.variables?.id === r.id} onPress={() => setStatus.mutate({ id: r.id, status: 'confirmed' })}>
                          {tf('espace.formation.confirmer', 'Confirmer')}</Button>
                      )}
                      {started && ['confirmed', 'attended', 'no_show'].includes(r.status) && (
                        <>
                          <Button size="sm" variant={r.status === 'attended' ? 'primary' : 'outline'} onPress={() => setStatus.mutate({ id: r.id, status: 'attended' })}>
                            {tf('espace.formation.present', 'Présent')}</Button>
                          <Button size="sm" variant={r.status === 'no_show' ? 'primary' : 'outline'} onPress={() => setStatus.mutate({ id: r.id, status: 'no_show' })}>
                            {tf('espace.formation.absent', 'Absent')}</Button>
                        </>
                      )}
                      {!started && (r.status === 'confirmed' || r.status === 'waitlisted') && (
                        <Button size="sm" variant="ghost" onPress={() => setStatus.mutate({ id: r.id, status: 'cancelled' })}>
                          {tf('espace.formation.annuler', 'Annuler')}</Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-subtle">{tf('espace.formation.aucun_inscrit_pour_l_instant', 'Aucun inscrit pour l’instant.')}</p>
          )}

          {!cancelled && !started && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Form
                saisie={{ nom: 'places', pour: s.id }}
                enregistreA={enregistre(saveCapacity)}
                className="flex flex-wrap items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveCapacity.mutate();
                }}
              >
                <TextField value={capacity} onChange={setCapacity} type="number" className="flex-1">
                  <Label>{tf('espace.formation.places', 'Places')}</Label>
                  <Input inputMode="numeric" min={1} placeholder={tf('espace.formation.illimite', 'Illimité')} />
                </TextField>
                <Button type="submit" variant="outline" isPending={saveCapacity.isPending} className="h-11">
                  {tf('espace.formation.mettre_a_jour', 'Mettre à jour')}</Button>
              </Form>
              {cancelling ? (
                <Form
                  saisie={{ nom: 'annulation-session', pour: s.id }}
                  className="flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    cancel.mutate();
                  }}
                >
                  <TextField value={cancelReason} onChange={setCancelReason} isRequired minLength={3} maxLength={500}>
                    <Label>{tf('espace.formation.motif_de_l_annulation', 'Motif de l’annulation')}</Label>
                    <TextArea rows={2} placeholder={tf('espace.formation.communique_aux_inscrits_par_email', 'Communiqué aux inscrits par email')} />
                  </TextField>
                  <div className="flex gap-2">
                    <Button type="submit" variant="danger" isPending={cancel.isPending}>{tf('espace.formation.annuler_la_session', 'Annuler la session')}</Button>
                    <Button variant="secondary" onPress={() => setCancelling(false)}>{tf('espace.formation.retour', 'Retour')}</Button>
                  </div>
                </Form>
              ) : (
                <div className="flex items-end">
                  <Button variant="danger-soft" onPress={() => setCancelling(true)}>
                    {tf('espace.formation.annuler_cette_session', 'Annuler cette session')}</Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
