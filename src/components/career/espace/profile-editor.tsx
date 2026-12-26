'use client';

import { msg, type Msg } from '@/lib/content/shared';
import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Input, Radio, RadioGroup, TextArea, TextField, toast } from '@heroui/react';
import { enregistre, Form, GroupeGarde } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { FileText, Plus, Trash, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { TagPicker } from '@/components/tags/tag-picker';
import type { TagChip } from '@/lib/tags/types';
import { useState } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { LoadFailure } from '@/components/load-failure';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import type { CandidateProfile, CvMeta } from '@/lib/career/types';
import { formatDate } from '@/lib/format';
import { ChipChoice, FormSelect, Toggle } from './form-bits';
import { useCareerMeta } from './use-meta';
import { useCities } from '@/lib/content/use-dictionary';
import { mb, useUploadLimits } from '@/lib/upload/limits';

type Draft = Omit<CandidateProfile, 'userId' | 'cvDocumentId'>;

const EMPTY: Draft = {
  headline: '',
  profession: '',
  specialties: [],
  experienceLevel: '',
  yearsExperience: 0,
  city: '',
  mobilityCities: [],
  contractTypes: [],
  availableFrom: null,
  summary: '',
  skills: [],
  languages: ['fr', 'ar'],
  experiences: [],
  education: [],
  isStudent: false,
  school: '',
  graduationYear: null,
  visibility: 'applications_only',
};

const VISIBILITY: { value: Draft['visibility']; title: Msg; text: Msg }[] = [
  { value: 'applications_only', title: msg('espace.emploi.candidatures_seulement_recommande', 'Candidatures seulement (recommandé)'), text: msg('espace.emploi.visibilite_candidatures_seulement', 'Seuls les recruteurs à qui vous postulez, ou qui ont déjà débloqué votre profil, voient votre profil et votre CV.') },
  { value: 'searchable', title: msg('espace.emploi.visible_dans_la_cvtheque', 'Visible dans la CVthèque'), text: msg('espace.emploi.les_recruteurs_peuvent_trouver_votre', 'Les recruteurs peuvent trouver votre profil anonyme (sans nom ni coordonnées) et vous contacter après l’avoir débloqué. Vous voyez qui l’a débloqué.') },
  { value: 'hidden', title: msg('espace.emploi.masque', 'Masqué'), text: msg('espace.emploi.votre_profil_n_est_visible_par_personne', 'Votre profil n’apparaît plus. Les recruteurs qui l’ont déjà débloqué le voient encore, sauf si vous supprimez votre compte. Vos candidatures déjà envoyées restent chez les recruteurs.') },
];

const CONTRACT_ORDER = ['cdi', 'cdd', 'replacement', 'shift', 'collaboration', 'internship'];

/** Profil candidat (Career et Campus) : informations, CV, confidentialité et transparence des déblocages. */
export function ProfileEditor() {
  const { t: tf } = useDictionary();
  const meta = useCareerMeta();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['career-profile'], queryFn: () => clientFetch<{ profile: CandidateProfile | null; cv: CvMeta; tags?: TagChip[] }>('/api/career/profile') });
  if (q.isPending || meta.isPending) return <div className="h-[70vh] animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!q.data || !meta.data) return <LoadFailure error={q.error ?? meta.error} onRetry={() => void Promise.all([q.refetch(), meta.refetch()])}>{tf('espace.emploi.impossible_de_charger_votre_profil', 'Impossible de charger votre profil. Réessayez dans un instant.')}</LoadFailure>;
  const initial: Draft = q.data.profile ? { ...EMPTY, ...q.data.profile, summary: q.data.profile.summary ?? '', school: q.data.profile.school ?? '' } : EMPTY;
  return (
    <>
      <PageTitle title={tf('espace.emploi.profil_candidat', 'Profil candidat')} subtitle={tf('espace.emploi.un_seul_profil_pour_postuler_en_un_clic', 'Un seul profil pour postuler en un clic à toutes les offres d’emploi et du Campus.')} />
      <div className="grid gap-5">
        <CvBlock cv={q.data.cv} hasProfile={Boolean(q.data.profile)} onChange={() => void qc.invalidateQueries({ queryKey: ['career-profile'] })} />
        <ProfileForm key={q.data.profile?.headline ?? 'new'} initial={initial} initialTags={q.data.tags ?? []} meta={meta.data} onSaved={() => void qc.invalidateQueries({ queryKey: ['career-profile'] })} />
        {q.data.profile && <Unlocks />}
      </div>
    </>
  );
}

function Card({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="rounded-[var(--radius)] shadow-card bg-card p-5">
      <h2 className="mb-4 text-lg font-bold text-brand-ink">{title}</h2>
      {children}
    </section>
  );
}

function CvBlock({ cv, hasProfile, onChange }: { cv: CvMeta; hasProfile: boolean; onChange: () => void }) {
  const { t: tf } = useDictionary();
  const limits = useUploadLimits();
  const upload = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.set('cv', file);
      return clientFetch('/api/career/profile/cv', { form });
    },
    onSuccess: () => {
      toast.success(tf('espace.emploi.cv_enregistre', 'CV enregistré'));
      onChange();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: () => clientFetch('/api/career/profile/cv', { method: 'DELETE' }),
    onSuccess: onChange,
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const open = async () => {
    try {
      const r = await clientFetch<{ url: string }>('/api/career/profile/cv/link');
      window.open(`${process.env.NEXT_PUBLIC_API_URL}${r.url}`, '_blank', 'noopener');
    } catch (e) {
      toast.danger(errorMessage(e));
    }
  };
  return (
    <Card title={tf('espace.emploi.mon_cv', 'Mon CV')}>
      {!hasProfile ? (
        <p className="text-sm text-subtle">{tf('espace.emploi.enregistrez_d_abord_votre_profil_ci', 'Enregistrez d’abord votre profil ci-dessous, puis ajoutez votre CV.')}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {cv ? (
            <button type="button" onClick={() => void open()} className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-semibold text-ink hover:bg-page">
              <FileText size={18} className="text-brand" aria-hidden /> {cv.filename}
              <span className="font-normal text-subtle-2">· {formatDate(cv.createdAt)}</span>
            </button>
          ) : (
            <p className="text-sm text-subtle">{tf('espace.emploi.aucun_cv_ajoutez_le_pour_postuler_en_un', 'Aucun CV : ajoutez-le pour postuler en un clic.')}</p>
          )}
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover">
            <UploadSimple size={18} aria-hidden /> {upload.isPending ? tf('espace.emploi.envoi', 'Envoi…') : cv ? tf('espace.emploi.remplacer', 'Remplacer') : tf('espace.emploi.ajouter_mon_cv', 'Ajouter mon CV')}
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              disabled={upload.isPending}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                if (f.size > mb(limits.cvMb)) return void toast.danger(tf('espace.emploi.fichier_trop_lourd_max_mo', 'Fichier trop lourd ({max} Mo maximum).', { max: limits.cvMb }));
                upload.mutate(f);
              }}
            />
          </label>
          {cv && (
            <Button variant="ghost" size="sm" isPending={remove.isPending} onPress={() => remove.mutate()}>
              {tf('espace.emploi.supprimer', 'Supprimer')}</Button>
          )}
          <p className="w-full text-xs text-subtle-2">{tf('espace.emploi.pdf_ou_word_docx_max_mo_chaque', 'PDF ou Word (.docx), {max} Mo maximum. Chaque fichier est analysé par un antivirus.', { max: limits.cvMb })}</p>
        </div>
      )}
    </Card>
  );
}

function ProfileForm({ initial, initialTags, meta, onSaved }: { initial: Draft; initialTags: TagChip[]; meta: NonNullable<ReturnType<typeof useCareerMeta>['data']>; onSaved: () => void }) {
  const { t: tf } = useDictionary();
  // Villes : liste unique modifiable dans l'admin (Libellés et listes > Villes proposées)
  const CITIES = useCities();
  const [d, setD] = useState<Draft>(initial);
  // Compétences : choisies dans le vocabulaire Wisal (les spécialités restent des cases à cocher)
  const [skills, setSkills] = useState<TagChip[]>(initialTags.filter((t) => t.facet === 'skill'));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const save = useMutation({
    mutationFn: () =>
      clientFetch('/api/career/profile', {
        method: 'PUT',
        body: {
          ...d,
          tags: skills.map((t) => t.slug),
          summary: d.summary?.trim() || null,
          school: d.isStudent ? d.school?.trim() || null : null,
          graduationYear: d.isStudent ? d.graduationYear : null,
          availableFrom: d.availableFrom || null,
          experiences: d.experiences.filter((e) => e.title && e.employer && e.from).map((e) => ({ ...e, to: e.to || undefined, city: e.city || undefined })),
          education: d.education.filter((e) => e.diploma && e.school).map((e) => ({ ...e, year: e.year || undefined })),
        },
      }),
    onSuccess: () => {
      setErrors({});
      toast.success(tf('espace.emploi.profil_enregistre', 'Profil enregistré'));
      onSaved();
    },
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });
  const isDentist = ['dentist', 'orthodontist', 'oral_surgeon', 'pediatric_dentist'].includes(d.profession);

  return (
    <Form
      protege={!save.isPending}
      saisie={{ nom: 'profil-candidat', pour: null }}
      enregistreA={enregistre(save)}
      validationErrors={errors}
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Card title={tf('espace.emploi.informations', 'Informations')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField value={d.headline} onChange={(v) => set('headline', v)} name="headline" isRequired minLength={5} maxLength={120} className="sm:col-span-2">
            <Label>{tf('espace.emploi.titre_du_profil', 'Titre du profil')}</Label>
            <Input placeholder={tf('espace.emploi.ex_assistante_dentaire_5_ans_en', 'Ex. : Assistante dentaire, 5 ans en omnipratique')} />
            <FieldError />
          </TextField>
          <FormSelect name="profession" label={tf('espace.emploi.metier', 'Métier')} value={d.profession || null} onChange={(v) => set('profession', v)} options={Object.entries(meta.professions)} isRequired />
          <FormSelect name="experienceLevel" label={tf('espace.emploi.niveau_d_experience', 'Niveau d’expérience')} value={d.experienceLevel || null} onChange={(v) => set('experienceLevel', v)} options={Object.entries(meta.experienceLevels)} isRequired />
          <FormSelect name="city" label={tf('espace.emploi.ville', 'Ville')} value={d.city || null} onChange={(v) => set('city', v)} options={CITIES.map((c) => [c, c])} isRequired />
          <TextField value={String(d.yearsExperience)} onChange={(v) => set('yearsExperience', Math.max(0, Math.min(60, Number(v.replace(/\D/g, '')) || 0)))} name="yearsExperience" inputMode="numeric">
            <Label optional>{tf('espace.emploi.annees_d_experience', 'Années d’expérience')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField value={d.availableFrom ?? ''} onChange={(v) => set('availableFrom', v || null)} name="availableFrom" type="date">
            <Label optional>{tf('espace.emploi.disponible_a_partir_du', 'Disponible à partir du')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <div className="sm:col-span-2">
            <GroupeGarde nom={tf('espace.emploi.competences', 'Compétences')} value={skills} onChange={setSkills}>
              <TagPicker label={tf('espace.emploi.competences', 'Compétences')} description={tf('espace.emploi.choisies_dans_la_liste_commune_les', 'Choisies dans la liste commune : les recruteurs vous trouvent par ces compétences et nous vous proposons les offres qui les demandent.')} facets={['skill']} value={skills} onChange={setSkills} />
            </GroupeGarde>
          </div>
          <TextField value={d.summary ?? ''} onChange={(v) => set('summary', v)} name="summary" maxLength={2000} className="sm:col-span-2">
            <Label optional>{tf('espace.emploi.presentation', 'Présentation')}</Label>
            <TextArea rows={4} placeholder={tf('espace.emploi.votre_parcours_ce_que_vous_recherchez', 'Votre parcours, ce que vous recherchez…')} />
            <FieldError />
          </TextField>
        </div>
      </Card>

      <Card title={tf('espace.emploi.ce_que_je_recherche', 'Ce que je recherche')}>
        <div className="grid gap-5">
          <ChipChoice label={tf('espace.emploi.contrats_souhaites', 'Contrats souhaités')} options={CONTRACT_ORDER.filter((k) => meta.contractTypes[k]).map((k) => [k, meta.contractTypes[k]!])} value={d.contractTypes} onChange={(v) => set('contractTypes', v)} />
          <ChipChoice label={tf('espace.emploi.autres_villes_possibles', 'Autres villes possibles')} options={CITIES.filter((c) => c !== d.city).map((c) => [c, c])} value={d.mobilityCities} onChange={(v) => set('mobilityCities', v)} max={10} />
          {isDentist && <ChipChoice label={tf('espace.emploi.specialites', 'Spécialités')} options={Object.entries(meta.specialties)} value={d.specialties} onChange={(v) => set('specialties', v)} />}
          <ChipChoice label={tf('espace.emploi.langues', 'Langues')} options={Object.entries(meta.languages)} value={d.languages} onChange={(v) => set('languages', v)} />
        </div>
      </Card>

      <Card title={tf('espace.emploi.experiences_et_formation', 'Expériences et formation')}>
        <div className="grid gap-6">
          <Rows
            title={tf('espace.emploi.experiences', 'Expériences')}
            addLabel={tf('espace.emploi.ajouter_une_experience', 'Ajouter une expérience')}
            rows={d.experiences}
            onChange={(v) => set('experiences', v)}
            empty={{ title: '', employer: '', city: '', from: '', to: '' }}
            render={(row, update) => (
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField value={row.title} onChange={(v) => update({ ...row, title: v })} aria-label={tf('espace.emploi.poste', 'Poste')}><Label>{tf('espace.emploi.poste', 'Poste')}</Label><Input /></TextField>
                <TextField value={row.employer} onChange={(v) => update({ ...row, employer: v })}><Label>{tf('espace.emploi.cabinet_ou_employeur', 'Cabinet ou employeur')}</Label><Input /></TextField>
                <TextField value={row.from} onChange={(v) => update({ ...row, from: v })} type="month"><Label>{tf('espace.emploi.debut', 'Début')}</Label><Input /></TextField>
                <TextField value={row.to ?? ''} onChange={(v) => update({ ...row, to: v })} type="month"><Label>{tf('espace.emploi.fin_vide_si_en_poste', 'Fin (vide si en poste)')}</Label><Input /></TextField>
              </div>
            )}
          />
          <Rows
            title={tf('espace.emploi.diplomes', 'Diplômes')}
            addLabel={tf('espace.emploi.ajouter_un_diplome', 'Ajouter un diplôme')}
            rows={d.education}
            onChange={(v) => set('education', v)}
            empty={{ diploma: '', school: '', year: undefined }}
            render={(row, update) => (
              <div className="grid gap-3 sm:grid-cols-3">
                <TextField value={row.diploma} onChange={(v) => update({ ...row, diploma: v })}><Label>{tf('espace.emploi.diplome', 'Diplôme')}</Label><Input /></TextField>
                <TextField value={row.school} onChange={(v) => update({ ...row, school: v })}><Label>{tf('espace.emploi.ecole', 'École')}</Label><Input /></TextField>
                <TextField value={row.year ? String(row.year) : ''} onChange={(v) => update({ ...row, year: Number(v.replace(/\D/g, '')) || undefined })} inputMode="numeric"><Label>{tf('espace.emploi.annee', 'Année')}</Label><Input /></TextField>
              </div>
            )}
          />
        </div>
      </Card>

      <Card title={tf('espace.emploi.etudiant_ou_jeune_diplome', 'Étudiant ou jeune diplômé ?')}>
        <Toggle isSelected={d.isStudent} onChange={(v) => set('isStudent', v)}>{tf('espace.emploi.je_suis_etudiant_e_ou_jeune_diplome_e', 'Je suis étudiant(e) ou jeune diplômé(e) (Campus)')}</Toggle>
        {d.isStudent && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <TextField value={d.school ?? ''} onChange={(v) => set('school', v)} maxLength={160}>
              <Label>{tf('espace.emploi.ecole_ou_faculte', 'École ou faculté')}</Label>
              <Input placeholder={tf('espace.emploi.ex_faculte_de_medecine_dentaire_de', 'Ex. : Faculté de médecine dentaire de Casablanca')} />
            </TextField>
            <TextField name="graduationYear" value={d.graduationYear ? String(d.graduationYear) : ''} onChange={(v) => set('graduationYear', Number(v.replace(/\D/g, '')) || null)} inputMode="numeric">
              <Label>{tf('espace.emploi.annee_de_diplome', 'Année de diplôme')}</Label>
              <Input />
              <FieldError />
            </TextField>
          </div>
        )}
      </Card>

      <Card title={tf('espace.emploi.confidentialite', 'Confidentialité')} id="visibilite">
        <RadioGroup isRequired value={d.visibility} onChange={(v) => set('visibility', v as Draft['visibility'])} name="visibility" aria-label={tf('espace.emploi.visibilite_du_profil', 'Visibilité du profil')}>
          {VISIBILITY.map((o) => (
            // Se rendre visible aux recruteurs est un accord : jamais remis par le site après une session expirée (24/12/2026)
            <Radio key={o.value} value={o.value} {...(o.value === 'searchable' ? { 'data-accord': '' } : {})} className="rounded-xl border border-line p-3 data-[selected=true]:border-brand data-[selected=true]:bg-brand-soft">
              <Radio.Content className="items-start">
                <Radio.Control className="mt-0.5">
                  <Radio.Indicator />
                </Radio.Control>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-ink">{tf(o.title.key, o.title.fallback)}</span>
                  <span className="text-xs text-subtle">{tf(o.text.key, o.text.fallback)}</span>
                </span>
              </Radio.Content>
            </Radio>
          ))}
        </RadioGroup>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-4 border-t border-line bg-page/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <Button type="submit" isPending={save.isPending} className="h-12 w-full bg-brand font-semibold text-white sm:w-auto sm:px-8">
          {tf('espace.emploi.enregistrer_mon_profil', 'Enregistrer mon profil')}</Button>
      </div>
    </Form>
  );
}

function Rows<T>({ title, addLabel, rows, onChange, empty, render }: { title: string; addLabel: string; rows: T[]; onChange: (v: T[]) => void; empty: T; render: (row: T, update: (r: T) => void) => React.ReactNode }) {
  const { t: tf } = useDictionary();
  return (
    <GroupeGarde nom={title} value={rows} onChange={onChange}>
    <div>
      <h3 className="mb-2 font-semibold text-brand-ink" style={{ fontFamily: 'var(--font-sans)', letterSpacing: 0 }}>{title}</h3>
      <div className="grid gap-3">
        {rows.map((r, i) => (
          <div key={i} className="relative rounded-xl border border-line p-3 pr-12">
            {render(r, (nr) => onChange(rows.map((x, j) => (j === i ? nr : x))))}
            <button type="button" aria-label={tf('espace.emploi.retirer', 'Retirer')} onClick={() => onChange(rows.filter((_, j) => j !== i))} className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-page hover:text-danger">
              <Trash size={18} />
            </button>
          </div>
        ))}
      </div>
      {rows.length < 20 && (
        <button type="button" onClick={() => onChange([...rows, { ...empty }])} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
          <Plus size={16} aria-hidden /> {addLabel}
        </button>
      )}
    </div>
    </GroupeGarde>
  );
}

function Unlocks() {
  const { t: tf } = useDictionary();
  const q = useQuery({ queryKey: ['career-unlocks'], queryFn: () => clientFetch<{ items: { createdAt: string; organization: string | null; recruiterFirstName: string }[] }>('/api/career/profile/unlocks') });
  return (
    <Card title={tf('espace.emploi.qui_a_debloque_mon_profil', 'Qui a débloqué mon profil')}>
      {q.isPending ? (
        <div className="h-16 animate-pulse rounded-xl bg-page" />
      ) : q.data?.items.length ? (
        <ul className="divide-y divide-line text-sm">
          {q.data.items.map((u, i) => (
            <li key={i} className="flex justify-between gap-3 py-2">
              <span className="text-ink">{u.organization ?? `${u.recruiterFirstName} (recruteur)`}</span>
              <span className="text-subtle">{formatDate(u.createdAt)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-subtle">{tf('espace.emploi.personne_pour_l_instant_les_recruteurs', 'Personne pour l’instant. Les recruteurs qui débloquent votre profil depuis la CVthèque apparaissent ici.')}</p>
      )}
    </Card>
  );
}
