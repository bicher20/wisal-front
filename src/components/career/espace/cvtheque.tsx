'use client';

import { Button, Modal, toast } from '@heroui/react';
import { Coins, DownloadSimple, EnvelopeSimple, LockKey, LockKeyOpen, Phone } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { FilterSelect } from '@/components/ui/filter-select';
import { ApiError, clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';
import { label } from '@/lib/career/format';
import type { AnonymousCandidate, CandidateView } from '@/lib/career/types';
import { formatDate } from '@/lib/format';
import { ProfileSummary } from './recruiter';
import { useCareerMeta } from './use-meta';
import { useCities, useDictionary } from '@/lib/content/use-dictionary';

type Search = { items: AnonymousCandidate[]; total: number; page: number; pages: number; unlockCost: number; balance: number };
type Filters = { profession: string | null; city: string | null; experienceLevel: string | null; contractType: string | null; student: string | null };

/**
 * CVthèque (benchmark Indeed Smart Sourcing, ReKrute) : profils anonymes, déblocage des coordonnées et du CV
 * contre des crédits, une seule fois par profil. Solde et coût toujours visibles avant de payer.
 */
export function CvTheque() {
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const allCities = useDictionary().t('commun.toutes_villes', 'Toutes les villes');
  const meta = useCareerMeta();
  const qc = useQueryClient();
  const [f, setF] = useState<Filters>({ profession: null, city: null, experienceLevel: null, contractType: null, student: null });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const qs = new URLSearchParams(Object.entries({ ...f, page: String(page) }).filter((e): e is [string, string] => !!e[1])).toString();
  const q = useQuery({ queryKey: ['career-cvtheque', qs], queryFn: () => clientFetch<Search>(`/api/career/candidates?${qs}`) });
  const set = (patch: Partial<Filters>) => {
    setPage(1);
    setF((x) => ({ ...x, ...patch }));
  };
  const m = meta.data;

  if (q.isError && q.error instanceof ApiError && q.error.status === 403)
    return (
      <>
        <PageTitle title="CVthèque" />
        <p className="rounded-[var(--radius)] border border-line bg-card p-6 text-sm text-subtle">La CVthèque est réservée aux structures qui recrutent (cabinets, laboratoires, fournisseurs, organismes de formation).</p>
      </>
    );

  return (
    <>
      <PageTitle
        title="CVthèque"
        subtitle="Profils de candidats disponibles, anonymes jusqu’au déblocage. Débloquer un profil donne accès à ses coordonnées et à son CV, définitivement."
        action={
          q.data && (
            <Link href="/espace/credits" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-page">
              <Coins size={18} className="text-brand" aria-hidden /> {q.data.balance} crédit{q.data.balance > 1 ? 's' : ''}
            </Link>
          )
        }
      />
      {m && (
        <div className="mb-4 grid gap-3 rounded-[var(--radius)] border border-line bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
          <FilterSelect label="Métier" value={f.profession} onChange={(v) => set({ profession: v })} options={Object.entries(m.professions)} allLabel="Tous les métiers" />
          <FilterSelect label="Ville" value={f.city} onChange={(v) => set({ city: v })} options={CITIES.map((c) => [c, c])} allLabel={allCities} />
          <FilterSelect label="Expérience" value={f.experienceLevel} onChange={(v) => set({ experienceLevel: v })} options={Object.entries(m.experienceLevels)} allLabel="Tous niveaux" />
          <FilterSelect label="Contrat recherché" value={f.contractType} onChange={(v) => set({ contractType: v })} options={Object.entries(m.contractTypes)} allLabel="Tous" />
          <FilterSelect label="Profil" value={f.student} onChange={(v) => set({ student: v })} options={[['true', 'Étudiants / jeunes diplômés'], ['false', 'Professionnels']]} allLabel="Tous" />
        </div>
      )}
      {q.isPending || !m ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : q.isError ? (
        <p role="alert" className="text-sm text-danger">{errorMessage(q.error)}</p>
      ) : q.data.items.length ? (
        <>
          <p className="mb-2 text-sm text-subtle">{q.data.total} profil{q.data.total > 1 ? 's' : ''} · {q.data.unlockCost} crédit{q.data.unlockCost > 1 ? 's' : ''} par déblocage</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {q.data.items.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 rounded-[var(--radius)] border border-line bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-ink">{c.headline}</p>
                  {c.unlocked ? <LockKeyOpen size={20} className="shrink-0 text-ok" aria-label="Débloqué" /> : <LockKey size={20} className="shrink-0 text-subtle-2" aria-label="Anonyme" />}
                </div>
                <p className="text-sm text-subtle">
                  {c.professionLabel} · {label(m.experienceLevels, c.experienceLevel)} · {c.city}
                  {c.isStudent ? ' · Étudiant(e)' : ''}
                </p>
                {c.skills.length > 0 && <p className="text-xs text-subtle-2">{c.skills.slice(0, 5).join(' · ')}</p>}
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="text-xs text-subtle-2">Mis à jour le {formatDate(c.updatedAt)}</span>
                  <Button size="sm" variant={c.unlocked ? 'outline' : 'primary'} className={c.unlocked ? '' : 'bg-brand text-white'} onPress={() => setOpen(c.id)}>
                    {c.unlocked ? 'Voir le profil' : 'Voir et débloquer'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {q.data.pages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <Button variant="outline" size="sm" isDisabled={page <= 1} onPress={() => setPage(page - 1)}>Précédent</Button>
              <span className="text-subtle">Page {page} sur {q.data.pages}</span>
              <Button variant="outline" size="sm" isDisabled={page >= q.data.pages} onPress={() => setPage(page + 1)}>Suivant</Button>
            </div>
          )}
        </>
      ) : (
        <p className="rounded-[var(--radius)] border border-line bg-card p-6 text-sm text-subtle">Aucun profil ne correspond. Élargissez les filtres, ou publiez une offre pour recevoir des candidatures.</p>
      )}
      {open && m && <CandidateModal id={open} meta={m} balance={q.data?.balance ?? 0} onClose={() => setOpen(null)} onUnlocked={() => void qc.invalidateQueries({ queryKey: ['career-cvtheque'] })} />}
    </>
  );
}

export function CandidateModal({ id, meta, balance, onClose, onUnlocked }: { id: string; meta: NonNullable<ReturnType<typeof useCareerMeta>['data']>; balance: number; onClose: () => void; onUnlocked: () => void }) {
  const qc = useQueryClient();
  const view = useQuery({ queryKey: ['career-candidate', id], queryFn: () => clientFetch<CandidateView>(`/api/career/candidates/${id}`) });
  const unlock = useMutation({
    mutationFn: () => clientFetch<CandidateView & { charged: number; balance: number }>(`/api/career/candidates/${id}/unlock`, { method: 'POST' }),
    onSuccess: (r) => {
      qc.setQueryData(['career-candidate', id], r);
      toast.success(r.charged ? `Profil débloqué (${r.charged} crédit${r.charged > 1 ? 's' : ''})` : 'Profil déjà débloqué');
      onUnlocked();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const v = view.data;
  return (
    <Modal>
      <Modal.Backdrop isOpen onOpenChange={(o) => !o && onClose()}>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[640px]">
            <Modal.CloseTrigger aria-label="Fermer" />
            <Modal.Header>
              <Modal.Heading>{v ? v.profile.headline : 'Profil'}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="max-h-[70dvh] overflow-y-auto">
              {!v ? (
                <div className="h-40 animate-pulse rounded-xl bg-page" />
              ) : v.access === 'anonymous' ? (
                <div className="grid gap-4">
                  <p className="text-sm text-subtle">
                    {v.profile.professionLabel} · {label(meta.experienceLevels, v.profile.experienceLevel)} · {v.profile.yearsExperience} an{v.profile.yearsExperience > 1 ? 's' : ''} d’expérience · {v.profile.city}
                  </p>
                  {v.profile.contractTypes.length > 0 && <p className="text-sm text-ink">Recherche : {v.profile.contractTypes.map((c) => label(meta.contractTypes, c)).join(', ')}</p>}
                  <div className="rounded-xl bg-brand-soft p-4 text-sm text-brand-ink">
                    <p className="font-semibold">Débloquer ce profil : {v.unlockCost} crédit{v.unlockCost > 1 ? 's' : ''}</p>
                    <p className="mt-1">Vous accédez au nom, à l’email, au téléphone, au parcours complet et au CV, sans limite de durée. Le candidat est informé que votre structure a consulté son profil.</p>
                    <p className="mt-1">Solde actuel : {balance} crédit{balance > 1 ? 's' : ''}.</p>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4">
                  <div className="flex flex-wrap gap-2">
                    <span className="w-full text-lg font-bold text-ink">{v.contact.firstName} {v.contact.lastName}</span>
                    <a href={`mailto:${v.contact.email}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-ink hover:bg-page"><EnvelopeSimple size={18} aria-hidden /> {v.contact.email}</a>
                    {v.contact.phone && <a href={`tel:${v.contact.phone}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-ink hover:bg-page"><Phone size={18} aria-hidden /> {v.contact.phone}</a>}
                    {v.cv && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const r = await clientFetch<{ url: string }>(`/api/career/candidates/${id}/cv-link`);
                            window.open(`${process.env.NEXT_PUBLIC_API_URL}${r.url}`, '_blank', 'noopener');
                          } catch (e) {
                            toast.danger(errorMessage(e));
                          }
                        }}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-ink"
                      >
                        <DownloadSimple size={18} aria-hidden /> Télécharger le CV
                      </button>
                    )}
                  </div>
                  <ProfileSummary p={v.profile} meta={meta} />
                </div>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onPress={onClose}>Fermer</Button>
              {v?.access === 'anonymous' &&
                (balance >= v.unlockCost ? (
                  <Button className="bg-brand text-white" isPending={unlock.isPending} onPress={() => unlock.mutate()}>
                    Débloquer ({v.unlockCost} crédit{v.unlockCost > 1 ? 's' : ''})
                  </Button>
                ) : (
                  <Link href="/espace/credits" className="inline-flex h-10 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">Obtenir des crédits</Link>
                ))}
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
