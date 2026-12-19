'use client';

import { Button, Label, TextArea, TextField, toast } from '@heroui/react';
import { ArrowLeft, DownloadSimple, EnvelopeSimple, Eye, Phone, Plus } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { DeleteControl, useFocusParams } from '@/components/account/my-ads';
import { FeatureListing, usePromotionData } from '@/components/promotions/feature-listing';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { label, STATUS_TONE } from '@/lib/career/format';
import type { CvMeta, FullCandidate, JobDetail, ManagedJob, ReceivedApplication } from '@/lib/career/types';
import { formatDate } from '@/lib/format';
import { FocusRow } from './focus-row';
import { JobForm } from './job-form';
import { MatchingProfiles } from './matching';
import { useCareerMeta } from './use-meta';
import { useDictionary } from '@/lib/content/use-dictionary';

const LISTING_STATUS_DEFAULT: Record<string, { label: string; tone: string }> = {
  draft: { label: 'Brouillon', tone: 'bg-page text-subtle' },
  pending_review: { label: 'En vérification', tone: 'bg-brand-soft text-brand-ink' },
  published: { label: 'En ligne', tone: 'bg-ok-soft text-ok' },
  rejected: { label: 'Refusée', tone: 'bg-page text-danger' },
  expired: { label: 'Expirée', tone: 'bg-page text-subtle-2' },
  archived: { label: 'Archivée', tone: 'bg-page text-subtle-2' },
};

const PIPELINE = ['submitted', 'viewed', 'shortlisted', 'interview', 'offer', 'hired', 'rejected'] as const;

async function openSignedLink(path: string) {
  try {
    const r = await clientFetch<{ url: string }>(path);
    window.open(`${process.env.NEXT_PUBLIC_API_URL}${r.url}`, '_blank', 'noopener');
  } catch (e) {
    toast.danger(errorMessage(e));
  }
}

/** Liste des offres gérées (propres ou de la structure), avec compteurs de candidatures. */
export function MyJobs() {
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const LISTING_STATUS = dictionary.labels('statut.offre_emploi', LISTING_STATUS_DEFAULT);
  const q = useQuery({ queryKey: ['career-my-jobs'], queryFn: () => clientFetch<{ items: ManagedJob[] }>('/api/career/my-jobs') });
  // #57 : liens entrants ?annonce= / ?promouvoir= (offre mise en évidence, choix de formule « À la une » ouvert)
  const { focus, promote } = useFocusParams();
  const promo = usePromotionData();
  return (
    <>
      <PageTitle
        title="Mes offres"
        subtitle="Les candidatures arrivent ici avec le CV. Répondez vite : les candidats sont prévenus à chaque étape."
        action={
          <Link href="/espace/career/offres/nouvelle" className="inline-flex h-11 items-center gap-1 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-ink">
            <Plus size={16} aria-hidden /> Publier une offre
          </Link>
        }
      />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : q.isError ? (
        <p role="alert" className="text-sm text-danger">{errorMessage(q.error)}</p>
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
          {q.data.items.map((j) => {
            const st = LISTING_STATUS[j.status] ?? { label: j.status, tone: 'bg-page text-subtle' };
            return (
              <FocusRow key={j.id} id={j.id} highlight={focus === j.id}>
                <Link href={`/espace/career/offres/${j.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-page">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">{j.title}</span>
                    <span className="text-xs text-subtle">
                      {j.city} · {j.viewsCount} vue{j.viewsCount > 1 ? 's' : ''}
                      {j.expiresAt ? ` · jusqu’au ${formatDate(j.expiresAt)}` : ''}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-sm text-ink">
                      {j.applications} candidature{j.applications > 1 ? 's' : ''}
                      {j.newApplications ? <span className="ml-1 rounded-full bg-brand px-1.5 text-xs font-bold text-white">{j.newApplications}</span> : null}
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
                  </span>
                </Link>
                {j.status === 'published' && j.canEdit && (
                  <div className="px-4 pb-3">
                    <FeatureListing listingId={j.id} offers={promo.offers} orders={promo.orders} defaultOpen={promote === j.id} />
                  </div>
                )}
              </FocusRow>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="Aucune offre" text="Publiez votre première offre : gratuite, vérifiée par l’équipe Wisal, en ligne 60 jours." action={<Link href="/espace/career/offres/nouvelle" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white">Publier une offre</Link>} />
      )}
    </>
  );
}

export function NewJob() {
  const meta = useCareerMeta();
  return (
    <>
      <PageTitle title="Publier une offre" subtitle="Quelques minutes suffisent. Les candidatures arrivent dans votre espace, avec le CV." />
      {meta.data ? <JobForm meta={meta.data} /> : <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}
    </>
  );
}

/** Une offre : candidatures par étape (pipeline) et, pour l'éditeur, modification et cycle de vie. */
export function ManageJob() {
  const dictionary = useDictionary();
  // Libellés des statuts modifiables dans l'admin (Libellés et listes > Statuts)
  const LISTING_STATUS = dictionary.labels('statut.offre_emploi', LISTING_STATUS_DEFAULT);
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const meta = useCareerMeta();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'apps' | 'edit'>('apps');
  const [filter, setFilter] = useState<string | null>(null);
  const jobs = useQuery({ queryKey: ['career-my-jobs'], queryFn: () => clientFetch<{ items: ManagedJob[] }>('/api/career/my-jobs') });
  const summary = jobs.data?.items.find((j) => j.id === id);
  const job = useQuery({ queryKey: ['career-my-job', id], enabled: !!summary?.canEdit, queryFn: () => clientFetch<JobDetail>(`/api/career/my-jobs/${id}`) });
  const apps = useQuery({
    queryKey: ['career-job-apps', id, filter],
    queryFn: () => clientFetch<{ items: ReceivedApplication[]; counts: Record<string, number> }>(`/api/career/my-jobs/${id}/applications${filter ? `?status=${filter}` : ''}`),
  });
  const action = useMutation({
    mutationFn: (a: 'renew' | 'archive' | 'submit') => clientFetch(`/api/career/my-jobs/${id}/${a}`, { method: 'POST' }),
    onSuccess: (_r, a) => {
      toast.success(a === 'renew' ? 'Offre prolongée' : a === 'archive' ? 'Offre archivée' : 'Offre envoyée en vérification');
      void qc.invalidateQueries({ queryKey: ['career-my-jobs'] });
      void qc.invalidateQueries({ queryKey: ['career-my-job', id] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });

  if (jobs.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!summary) return <p role="alert" className="text-sm text-danger">Offre introuvable ou accès non autorisé.</p>;
  const st = LISTING_STATUS[summary.status] ?? { label: summary.status, tone: '' };
  const statuses = meta.data?.applicationStatuses ?? {};
  const counts = apps.data?.counts ?? {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <Link href="/espace/career/offres" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> Mes offres
      </Link>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-ink">{summary.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-subtle">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.tone}`}>{st.label}</span>
            {summary.city} · {summary.viewsCount} vue{summary.viewsCount > 1 ? 's' : ''}
            {summary.status === 'published' && (
              <Link href={`/career/${summary.slug}`} className="inline-flex items-center gap-1 font-semibold text-brand-ink hover:underline">
                <Eye size={14} aria-hidden /> Voir l’offre
              </Link>
            )}
          </p>
          {summary.status === 'rejected' && summary.rejectionReason && <p className="mt-2 rounded-xl bg-page p-3 text-sm text-danger">Motif du refus : {summary.rejectionReason}</p>}
        </div>
        {summary.canEdit && (
          <div className="flex flex-wrap gap-2">
            {['published', 'expired'].includes(summary.status) && <Button variant="outline" size="sm" isPending={action.isPending && action.variables === 'renew'} onPress={() => action.mutate('renew')}>Prolonger</Button>}
            {['draft', 'rejected'].includes(summary.status) && <Button size="sm" className="bg-brand text-white" isPending={action.isPending && action.variables === 'submit'} onPress={() => action.mutate('submit')}>Envoyer en vérification</Button>}
            {summary.status !== 'archived' && <Button variant="ghost" size="sm" isPending={action.isPending && action.variables === 'archive'} onPress={() => action.mutate('archive')}>Archiver</Button>}
            {summary.canDelete && (
              <DeleteControl
                url={`/api/career/my-jobs/${id}`}
                deletable={summary.deletable}
                blockers={summary.blockers}
                archived={summary.status === 'archived'}
                onArchive={() => action.mutate('archive')}
                archivePending={action.isPending && action.variables === 'archive'}
                onDeleted={() => {
                  void qc.invalidateQueries({ queryKey: ['career-my-jobs'] });
                  router.push('/espace/career/offres');
                }}
              />
            )}
          </div>
        )}
      </div>

      {summary.canEdit && (
        <div role="tablist" aria-label="Offre" className="mb-4 flex gap-1 rounded-full bg-card p-1 sm:inline-flex">
          {(['apps', 'edit'] as const).map((t) => (
            <button key={t} role="tab" type="button" aria-selected={tab === t} onClick={() => setTab(t)} className={`h-10 flex-1 rounded-full px-4 text-sm font-semibold sm:flex-none ${tab === t ? 'bg-brand-soft text-brand-ink' : 'text-subtle hover:text-ink'}`}>
              {t === 'apps' ? `Candidatures (${total})` : 'Modifier l’offre'}
            </button>
          ))}
        </div>
      )}

      {tab === 'edit' && summary.canEdit ? (
        job.data && meta.data ? <JobForm meta={meta.data} job={job.data} /> : <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : (
        <>
          <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
            <button type="button" aria-pressed={!filter} onClick={() => setFilter(null)} className={`h-9 shrink-0 rounded-full border px-3 text-sm font-medium ${!filter ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-subtle'}`}>
              Toutes ({total})
            </button>
            {PIPELINE.map((s) => (
              <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(filter === s ? null : s)} className={`h-9 shrink-0 rounded-full border px-3 text-sm font-medium ${filter === s ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-card text-subtle'}`}>
                {statuses[s] ?? s} ({counts[s] ?? 0})
              </button>
            ))}
          </div>
          {apps.isPending ? (
            <div className="h-48 animate-pulse rounded-[var(--radius)] bg-card" />
          ) : apps.data?.items.length ? (
            <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] border border-line bg-card">
              {apps.data.items.map((a) => (
                <li key={a.id}>
                  <Link href={`/espace/career/candidatures-recues/${a.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-page">
                    <span className="min-w-0">
                      <span className={`block truncate ${a.status === 'submitted' ? 'font-bold' : 'font-semibold'} text-ink`}>
                        {a.candidate.firstName} {a.candidate.lastName}
                      </span>
                      <span className="text-xs text-subtle">
                        {a.headline ?? 'Profil non renseigné'}
                        {a.city ? ` · ${a.city}` : ''} · {formatDate(a.createdAt)}
                      </span>
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_TONE[a.status] ?? ''}`}>{statuses[a.status] ?? a.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-[var(--radius)] border border-line bg-card p-6 text-sm text-subtle">
              {summary.status === 'published' ? 'Pas encore de candidature à cette étape.' : 'Les candidatures arriveront dès que l’offre sera en ligne.'}
            </p>
          )}
          {/* #52 : profils de la CVthèque qui correspondent à l'offre */}
          <MatchingProfiles jobId={id} />
        </>
      )}
    </>
  );
}

type AppDetail = {
  id: string;
  status: string;
  createdAt: string;
  coverLetter: string | null;
  recruiterNote: string | null;
  job: { id: string; title: string; slug: string };
  candidate: { id: string; firstName: string; lastName: string; email: string; phone: string };
  profile: FullCandidate | null;
  cv: CvMeta;
  timeline: { toStatus: string; createdAt: string }[];
};

/** Détail d'une candidature reçue : coordonnées, CV, profil, étape et note privée. */
export function ReceivedApplicationView() {
  const { id } = useParams<{ id: string }>();
  const meta = useCareerMeta();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['career-received', id], queryFn: () => clientFetch<AppDetail>(`/api/career/received/${id}`) });
  const [note, setNote] = useState<string | null>(null);
  const move = useMutation({
    mutationFn: (b: { status: string; note?: string }) => clientFetch(`/api/career/received/${id}/status`, { body: b }),
    onSuccess: () => {
      toast.success('Candidature mise à jour');
      void qc.invalidateQueries({ queryKey: ['career-received', id] });
      void qc.invalidateQueries({ queryKey: ['career-job-apps'] });
      void qc.invalidateQueries({ queryKey: ['career-my-jobs'] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (q.isError) return <p role="alert" className="text-sm text-danger">{errorMessage(q.error)}</p>;
  const a = q.data;
  const statuses = meta.data?.applicationStatuses ?? {};
  const m = meta.data;
  const noteValue = note ?? a.recruiterNote ?? '';
  return (
    <>
      <Link href={`/espace/career/offres/${a.job.id}`} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> {a.job.title}
      </Link>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-5">
          <section className="rounded-[var(--radius)] border border-line bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h1 className="text-2xl font-bold text-ink">{a.candidate.firstName} {a.candidate.lastName}</h1>
                {a.profile && <p className="text-subtle">{a.profile.headline}</p>}
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_TONE[a.status] ?? ''}`}>{statuses[a.status] ?? a.status}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`mailto:${a.candidate.email}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-ink hover:bg-page"><EnvelopeSimple size={18} aria-hidden /> {a.candidate.email}</a>
              {a.candidate.phone && <a href={`tel:${a.candidate.phone}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-ink hover:bg-page"><Phone size={18} aria-hidden /> {a.candidate.phone}</a>}
              {a.cv && (
                <button type="button" onClick={() => void openSignedLink(`/api/career/received/${a.id}/cv-link`)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-ink">
                  <DownloadSimple size={18} aria-hidden /> CV ({a.cv.filename})
                </button>
              )}
            </div>
            {a.coverLetter && (
              <div className="mt-5">
                <h2 className="text-sm font-semibold text-ink">Message du candidat</h2>
                <p className="mt-1 whitespace-pre-line rounded-xl bg-page p-3 text-sm text-ink">{a.coverLetter}</p>
              </div>
            )}
          </section>
          {a.profile && m && <ProfileSummary p={a.profile} meta={m} />}
        </div>
        <aside className="grid gap-5 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-[var(--radius)] border border-line bg-card p-5">
            <h2 className="mb-3 font-bold text-ink">Étape</h2>
            {a.status === 'withdrawn' ? (
              <p className="text-sm text-subtle">Le candidat a retiré sa candidature.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {(['shortlisted', 'interview', 'offer', 'hired', 'rejected'] as const).map((s) => (
                  <Button key={s} size="sm" variant={a.status === s ? 'primary' : 'outline'} className={a.status === s ? 'bg-brand text-white' : ''} isDisabled={a.status === s} isPending={move.isPending && move.variables?.status === s} onPress={() => move.mutate({ status: s })}>
                    {statuses[s] ?? s}
                  </Button>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-subtle-2">Le candidat est prévenu par email (sauf pour la simple lecture).</p>
          </section>
          <section className="rounded-[var(--radius)] border border-line bg-card p-5">
            <TextField value={noteValue} onChange={setNote} maxLength={2000}>
              <Label>Note privée</Label>
              <TextArea rows={3} placeholder="Visible uniquement par votre équipe" />
            </TextField>
            <Button size="sm" variant="outline" className="mt-2" isDisabled={note === null} isPending={move.isPending && move.variables?.note !== undefined} onPress={() => move.mutate({ status: a.status === 'submitted' ? 'viewed' : (a.status as 'viewed'), note: noteValue })}>
              Enregistrer la note
            </Button>
          </section>
          <section className="rounded-[var(--radius)] border border-line bg-card p-5">
            <h2 className="mb-2 font-bold text-ink">Historique</h2>
            <ol className="grid gap-1 text-sm">
              {a.timeline.map((t, i) => (
                <li key={i} className="flex justify-between gap-2"><span className="text-ink">{statuses[t.toStatus] ?? t.toStatus}</span><span className="text-subtle">{formatDate(t.createdAt)}</span></li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
}

export function ProfileSummary({ p, meta }: { p: FullCandidate; meta: NonNullable<ReturnType<typeof useCareerMeta>['data']> }) {
  return (
    <section className="rounded-[var(--radius)] border border-line bg-card p-5">
      <h2 className="mb-3 text-lg font-bold text-ink">Profil</h2>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div><dt className="text-subtle">Métier</dt><dd className="font-semibold text-ink">{label(meta.professions, p.profession)}</dd></div>
        <div><dt className="text-subtle">Expérience</dt><dd className="font-semibold text-ink">{label(meta.experienceLevels, p.experienceLevel)}{p.yearsExperience > 0 ? ` · ${p.yearsExperience} an${p.yearsExperience > 1 ? 's' : ''}` : ''}</dd></div>
        <div><dt className="text-subtle">Ville</dt><dd className="font-semibold text-ink">{p.city}{p.mobilityCities.length ? ` (+ ${p.mobilityCities.join(', ')})` : ''}</dd></div>
        {p.availableFrom && <div><dt className="text-subtle">Disponible</dt><dd className="font-semibold text-ink">{formatDate(p.availableFrom)}</dd></div>}
        {p.contractTypes.length > 0 && <div className="sm:col-span-2"><dt className="text-subtle">Contrats recherchés</dt><dd className="font-semibold text-ink">{p.contractTypes.map((c) => label(meta.contractTypes, c)).join(', ')}</dd></div>}
        {p.skills.length > 0 && <div className="sm:col-span-2"><dt className="text-subtle">Compétences</dt><dd className="text-ink">{p.skills.join(' · ')}</dd></div>}
      </dl>
      {p.summary && <p className="mt-4 whitespace-pre-line text-sm text-ink">{p.summary}</p>}
      {p.experiences.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-ink">Expériences</h3>
          <ul className="mt-1 grid gap-1 text-sm text-ink">{p.experiences.map((e, i) => <li key={i}>{e.title} — {e.employer} <span className="text-subtle">({e.from}{e.to ? ` → ${e.to}` : ' → aujourd’hui'})</span></li>)}</ul>
        </div>
      )}
      {p.education.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-ink">Formation</h3>
          <ul className="mt-1 grid gap-1 text-sm text-ink">{p.education.map((e, i) => <li key={i}>{e.diploma} — {e.school}{e.year ? ` (${e.year})` : ''}</li>)}</ul>
        </div>
      )}
    </section>
  );
}
