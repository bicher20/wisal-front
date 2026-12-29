'use client';

import { Button, Modal, toast } from '@heroui/react';
import { Coins, DownloadSimple, EnvelopeSimple, LockKey, LockKeyOpen, Phone } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { StaleNotice } from '@/components/stale-notice';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import { useMe } from '@/lib/session';
import { FilterSelect } from '@/components/ui/filter-select';
import { StatutConfiance } from '@/components/ui/statut-confiance';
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
  const { t: tf } = useDictionary();
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const allCities = useDictionary().t('commun.toutes_villes', 'Toutes les villes');
  const meta = useCareerMeta();
  const { data: me } = useMe();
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

  // parcours-11 : profil non recruteur (candidat, étudiant, agence…) → explication et chemin utile, jamais une zone vide
  if (q.isError && q.error instanceof ApiError && q.error.status === 403) {
    const seeker = me?.accountType === 'candidate' || me?.accountType === 'student';
    return (
      <>
        <PageTitle title={tf('espace.emploi.cvtheque', 'CVthèque')} />
        <EmptyState
          title={tf('espace.emploi.cvtheque_reservee_titre', 'CVthèque réservée aux recruteurs')}
          text={tf('espace.emploi.la_cvtheque_est_reservee_aux_structures', 'La CVthèque est réservée aux structures qui recrutent (cabinets, laboratoires, fournisseurs, organismes de formation).') + (seeker ? ' ' + tf('espace.emploi.cvtheque_reservee_candidat', 'Rendez votre profil visible : les recruteurs vous trouveront ici.') : '')}
          action={
            <Link href={seeker ? '/espace/career/profil' : '/career'} className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white">
              {seeker ? tf('espace.emploi.cvtheque_mon_profil_candidat', 'Mon profil candidat') : tf('espace.emploi.cvtheque_voir_les_offres', 'Voir les offres d’emploi')}
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      <PageTitle
        title={tf('espace.emploi.cvtheque', 'CVthèque')}
        subtitle={tf('espace.emploi.profils_de_candidats_disponibles', 'Profils de candidats disponibles, anonymes jusqu’au déblocage. Débloquer un profil donne accès à ses coordonnées, et à son CV s’il en a déposé un, définitivement.')}
        action={
          q.data && (
            <Link href="/espace/credits" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-page">
              <Coins size={18} className="text-brand" aria-hidden /> {q.data.balance}{' '}{q.data.balance > 1 ? tf('espace.emploi.credit_pluriel', 'crédits') : tf('espace.emploi.credit', 'crédit')}
            </Link>
          )
        }
      />
      {m && (
        <div className="mb-4 grid gap-3 rounded-[var(--radius)] shadow-card bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
          <FilterSelect label={tf('espace.emploi.metier', 'Métier')} value={f.profession} onChange={(v) => set({ profession: v })} options={Object.entries(m.professions)} allLabel={tf('espace.emploi.tous_les_metiers', 'Tous les métiers')} />
          <FilterSelect label={tf('espace.emploi.ville', 'Ville')} value={f.city} onChange={(v) => set({ city: v })} options={CITIES.map((c) => [c, c])} allLabel={allCities} />
          <FilterSelect label={tf('espace.emploi.experience', 'Expérience')} value={f.experienceLevel} onChange={(v) => set({ experienceLevel: v })} options={Object.entries(m.experienceLevels)} allLabel={tf('espace.emploi.tous_niveaux', 'Tous niveaux')} />
          <FilterSelect label={tf('espace.emploi.contrat_recherche', 'Contrat recherché')} value={f.contractType} onChange={(v) => set({ contractType: v })} options={Object.entries(m.contractTypes)} allLabel={tf('espace.emploi.tous', 'Tous')} />
          <FilterSelect label={tf('espace.emploi.profil', 'Profil')} value={f.student} onChange={(v) => set({ student: v })} options={[['true', tf('espace.emploi.etudiants_jeunes_diplomes', 'Étudiants / jeunes diplômés')], ['false', tf('espace.emploi.professionnels', 'Professionnels')]]} allLabel={tf('espace.emploi.tous', 'Tous')} />
        </div>
      )}
      <StaleNotice query={q} />
      {q.isPending || !m ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data ? (
        <p role="alert" className="text-sm text-danger">{errorMessage(q.error)}</p>
      ) : q.data.items.length ? (
        <>
          <p className="mb-2 text-sm text-subtle">{q.data.total}{' '}{q.data.total > 1 ? tf('espace.emploi.profil_2_pluriel', 'profils') : tf('espace.emploi.profil_2', 'profil')} · {q.data.unlockCost}{' '}{q.data.unlockCost > 1 ? tf('espace.emploi.credit_pluriel', 'crédits') : tf('espace.emploi.credit', 'crédit')}{' ' + tf('espace.emploi.par_deblocage', 'par déblocage')}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {q.data.items.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 rounded-[var(--radius)] shadow-card bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-ink">{c.headline}</p>
                  {c.unlocked ? <LockKeyOpen size={20} className="shrink-0 text-ok" aria-label={tf('espace.emploi.debloque', 'Débloqué')} /> : <LockKey size={20} className="shrink-0 text-subtle-2" aria-label={tf('espace.emploi.anonyme', 'Anonyme')} />}
                </div>
                <p className="text-sm text-subtle">
                  {c.professionLabel} · {label(m.experienceLevels, c.experienceLevel)} · {c.city}
                  {c.isStudent ? tf('espace.emploi.etudiant_e', ' · Étudiant(e)') : ''}
                </p>
                {c.skills.length > 0 && <p className="text-sm text-subtle-2">{c.skills.slice(0, 5).join(' · ')}</p>}
                <div className="flex flex-wrap items-center gap-2">
                  {c.isExample && <StatutConfiance statut="exemple" />}
                  <span className="text-sm text-subtle">{c.hasCv ? tf('espace.emploi.cv_depose', 'CV déposé') : tf('espace.emploi.sans_cv', 'Sans CV')}</span>
                </div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="text-sm text-subtle-2">{tf('espace.emploi.mis_a_jour_le', 'Mis à jour le') + ' '}{formatDate(c.updatedAt)}</span>
                  <Button size="sm" variant={c.unlocked || c.isExample ? 'outline' : 'primary'} className={c.unlocked || c.isExample ? '' : 'bg-brand text-white'} onPress={() => setOpen(c.id)}>
                    {c.unlocked || c.isExample ? tf('espace.emploi.voir_le_profil', 'Voir le profil') : tf('espace.emploi.voir_et_debloquer', 'Voir et débloquer')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {q.data.pages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <Button variant="outline" size="sm" isDisabled={page <= 1} onPress={() => setPage(page - 1)}>{tf('espace.emploi.precedent', 'Précédent')}</Button>
              <span className="text-subtle">{tf('espace.emploi.page', 'Page') + ' '}{page}{' ' + tf('espace.emploi.sur', 'sur') + ' '}{q.data.pages}</span>
              <Button variant="outline" size="sm" isDisabled={page >= q.data.pages} onPress={() => setPage(page + 1)}>{tf('espace.emploi.suivant', 'Suivant')}</Button>
            </div>
          )}
        </>
      ) : (
        <p className="rounded-[var(--radius)] shadow-card bg-card p-6 text-sm text-subtle">{tf('espace.emploi.aucun_profil_ne_correspond_elargissez', 'Aucun profil ne correspond. Élargissez les filtres, ou publiez une offre pour recevoir des candidatures.')}</p>
      )}
      {open && m && <CandidateModal id={open} meta={m} balance={q.data?.balance ?? 0} onClose={() => setOpen(null)} onUnlocked={() => void qc.invalidateQueries({ queryKey: ['career-cvtheque'] })} />}
    </>
  );
}

export function CandidateModal({ id, meta, balance, onClose, onUnlocked }: { id: string; meta: NonNullable<ReturnType<typeof useCareerMeta>['data']>; balance: number; onClose: () => void; onUnlocked: () => void }) {
  const { t: tf } = useDictionary();
  const qc = useQueryClient();
  const view = useQuery({ queryKey: ['career-candidate', id], queryFn: () => clientFetch<CandidateView>(`/api/career/candidates/${id}`) });
  const unlock = useMutation({
    mutationFn: () => clientFetch<CandidateView & { charged: number; balance: number }>(`/api/career/candidates/${id}/unlock`, { method: 'POST' }),
    onSuccess: (r) => {
      qc.setQueryData(['career-candidate', id], r);
      toast.success(r.charged ? (r.charged > 1 ? tf('espace.emploi.profil_debloque_credits_n', 'Profil débloqué ({n} crédits)', { n: r.charged }) : tf('espace.emploi.profil_debloque_credits_1', 'Profil débloqué ({n} crédit)', { n: r.charged })) : tf('espace.emploi.profil_deja_debloque', 'Profil déjà débloqué'));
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
            <Modal.CloseTrigger aria-label={tf('espace.emploi.fermer', 'Fermer')} />
            <Modal.Header>
              <Modal.Heading>{v ? v.profile.headline : tf('espace.emploi.profil', 'Profil')}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="max-h-[70dvh] overflow-y-auto">
              {!v ? (
                <div className="h-40 animate-pulse rounded-xl bg-page" />
              ) : v.access === 'anonymous' ? (
                <div className="grid gap-4">
                  <p className="text-sm text-subtle">
                    {v.profile.professionLabel} · {label(meta.experienceLevels, v.profile.experienceLevel)} · {v.profile.yearsExperience}{' '}{v.profile.yearsExperience > 1 ? tf('espace.emploi.an_pluriel', 'ans') : tf('espace.emploi.an', 'an')}{' ' + tf('espace.emploi.d_experience', 'd’expérience ·') + ' '}{v.profile.city}
                  </p>
                  {v.profile.contractTypes.length > 0 && <p className="text-sm text-ink">{tf('espace.emploi.recherche', 'Recherche :') + ' '}{v.profile.contractTypes.map((c) => label(meta.contractTypes, c)).join(', ')}</p>}
                  {v.profile.isExample ? (
                    <p className="rounded-xl bg-page p-4 text-sm text-ink">{tf('espace.emploi.profil_exemple', 'Ce profil est un exemple : il ne correspond à aucun candidat. Il ne se débloque pas et ne coûte aucun crédit.')}</p>
                  ) : (
                  <div className="rounded-xl bg-brand-soft p-4 text-sm text-brand-ink">
                    <p className="font-semibold">{tf('espace.emploi.debloquer_ce_profil', 'Débloquer ce profil :') + ' '}{v.unlockCost}{' '}{v.unlockCost > 1 ? tf('espace.emploi.credit_pluriel', 'crédits') : tf('espace.emploi.credit', 'crédit')}</p>
                    <p className="mt-1">{v.profile.hasCv
                      ? tf('espace.emploi.vous_accedez_au_nom_a_l_email_au', 'Vous accédez au nom, à l’email, au téléphone, au parcours complet et au CV, sans limite de durée. Le candidat est informé que votre structure a consulté son profil.')
                      : tf('espace.emploi.vous_accedez_sans_cv', 'Ce candidat n’a pas déposé de CV. Vous accédez au nom, à l’email, au téléphone et au parcours saisi dans son profil, sans limite de durée. Il est informé que votre structure a consulté son profil.')}</p>
                    <p className="mt-1">{tf('espace.emploi.solde_actuel', 'Solde actuel :') + ' '}{balance}{' '}{balance > 1 ? tf('espace.emploi.credit_pluriel', 'crédits') : tf('espace.emploi.credit', 'crédit')}.</p>
                    {balance < v.unlockCost && <p className="mt-2 font-semibold">{tf('espace.emploi.credits_epuises', 'Il vous manque des crédits pour débloquer ce profil. Prenez un pack, ou contactez l’équipe Wisal.')}</p>}
                  </div>
                  )}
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
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover"
                      >
                        <DownloadSimple size={18} aria-hidden />{' ' + tf('espace.emploi.telecharger_le_cv', 'Télécharger le CV')}</button>
                    )}
                  </div>
                  <ProfileSummary p={v.profile} meta={meta} />
                </div>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onPress={onClose}>{tf('espace.emploi.fermer', 'Fermer')}</Button>
              {v?.access === 'anonymous' && !v.profile.isExample &&
                (balance >= v.unlockCost ? (
                  <Button className="bg-brand text-white" isPending={unlock.isPending} onPress={() => unlock.mutate()}>
                    {tf('espace.emploi.debloquer', 'Débloquer (')}{v.unlockCost}{' '}{v.unlockCost > 1 ? tf('espace.emploi.credit_pluriel', 'crédits') : tf('espace.emploi.credit', 'crédit')})
                  </Button>
                ) : (
                  <Link href="/espace/credits" className="inline-flex h-10 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white">{tf('espace.emploi.obtenir_des_credits', 'Obtenir des crédits')}</Link>
                ))}
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
