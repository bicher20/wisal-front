'use client';

import { Button, Input, TextArea, TextField, toast } from '@heroui/react';
import { enregistre, Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { MyAdsSkeleton, useAdsTexts } from '@/components/account/my-ads';
import { FormSelect, Toggle } from '@/components/career/espace/form-bits';
import { NotCleared } from '@/components/publish/not-cleared';
import { PhotoManager, type ServerPhoto } from '@/components/publish/photo-manager';
import { LoadFailure } from '@/components/load-failure';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { useCities } from '@/lib/content/use-dictionary';
import { patchClearing } from '@/lib/publish/clear';
import type { TransferDetail, TransferMeta } from '@/lib/transfer/types';

type Own = TransferDetail & { /** Toutes mes images, avec leur origine. */ photoItems?: ServerPhoto[]; status: string; rejectionReason: string | null; ownerPrice?: number | null };
type Draft = { title: string; description: string; city: string; district: string; price: string; priceVisible: boolean; budgetMax: string; revenueRange: string; chairs: string; yearsActive: string };

const toDraft = (l: Own): Draft => ({
  title: l.title,
  description: l.description,
  city: l.city,
  district: l.district ?? '',
  price: l.ownerPrice != null ? String(l.ownerPrice) : '',
  priceVisible: l.details.priceVisible === true,
  budgetMax: l.details.budgetMax ? String(l.details.budgetMax) : '',
  revenueRange: l.details.revenueRange ?? '',
  chairs: l.details.chairs ? String(l.details.chairs) : '',
  yearsActive: l.details.yearsActive != null ? String(l.details.yearsActive) : '',
});
const int = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(/\s/g, '')));
/** Choix « non précisé » d'une liste (une liste ne peut pas porter une valeur vide). */
const NONE = 'none';

/** Modifier une annonce de cession depuis l'espace : champs essentiels, photos, renvoi en vérification. */
export default function EditTransfer() {
  const { id } = useParams<{ id: string }>();
  const { tx } = useAdsTexts();
  // L'adresse de la fiche (slug) vient de la liste de l'annonceur ; la fiche complète est lue avec ses droits d'éditeur
  const mine = useQuery({ queryKey: ['my-transfer-listings'], queryFn: () => clientFetch<{ items: { id: string; slug: string }[] }>('/api/transfer/my-listings') });
  const slug = mine.data?.items.find((x) => x.id === id)?.slug;
  const detail = useQuery({ queryKey: ['transfer-own', slug], enabled: !!slug, queryFn: () => clientFetch<Own>(`/api/transfer/listings/${slug}`) });
  if (mine.isPending || (slug && detail.isPending)) return <MyAdsSkeleton />;
  if (!slug || !detail.data) {
    // Sans adresse alors que la liste est lue : l'annonce n'est pas (ou plus) à cette personne, ce n'est pas une panne
    const failed = slug ? detail : mine;
    return (
      <div className="grid gap-4">
        <BackLink />
        <LoadFailure error={failed.data ? null : failed.error} onRetry={() => void failed.refetch()}>{tx('espace.form.introuvable')}</LoadFailure>
      </div>
    );
  }
  return <TransferForm key={id} id={id} slug={slug} l={detail.data} />;
}

function BackLink() {
  const { tx } = useAdsTexts();
  return (
    <Link href="/espace/cessions" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
      <ArrowLeft size={16} aria-hidden /> {tx('espace.form.retour')}
    </Link>
  );
}

function TransferForm({ id, slug, l }: { id: string; slug: string; l: Own }) {
  const { tx } = useAdsTexts();
  const qc = useQueryClient();
  const meta = useQuery({ queryKey: ['transfer-meta'], queryFn: () => clientFetch<TransferMeta>('/api/transfer/meta'), staleTime: 3_600_000 });
  const [d, setD] = useState<Draft>(() => toDraft(l));
  // Villes : liste unique gérée dans l'admin
  const CITIES = useCities();
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** Photos en cours d'envoi : le formulaire attend la fin. */
  const [sending, setSending] = useState(false);

  const [refused, setRefused] = useState<string[]>([]);

  const save = useMutation({
    mutationFn: async (submit: boolean) => {
      const wanted = l.transaction === 'wanted';
      const saved = toDraft(l);
      // Valeur saisie ; null si le champ vient d'être vidé, pour l'effacer vraiment ; rien s'il n'a jamais été rempli (A01-16)
      const field = (key: string, k: keyof Draft, value: unknown) => (value !== undefined && value !== '' ? { [key]: value } : saved[k] ? { [key]: null } : {});
      const r = await patchClearing<{ slug?: string }>(`/api/transfer/my-listings/${id}`, {
        title: d.title,
        description: d.description,
        city: d.city,
        ...field('district', 'district', d.district.trim()),
        ...(wanted ? {} : field('price', 'price', int(d.price))),
        details: {
          priceVisible: d.priceVisible,
          ...(wanted ? field('budgetMax', 'budgetMax', int(d.budgetMax)) : {}),
          ...field('revenueRange', 'revenueRange', d.revenueRange),
          ...field('chairs', 'chairs', int(d.chairs)),
          ...field('yearsActive', 'yearsActive', int(d.yearsActive)),
        },
      });
      setRefused(r.refused);
      if (submit) await clientFetch(`/api/transfer/my-listings/${id}/submit`, { method: 'POST' });
      return { submit, refused: r.refused, slug: r.result?.slug };
    },
    onSuccess: (r) => {
      setErrors({});
      if (r.submit) toast.success(tx('espace.form.envoyer_ok'));
      else if (!r.refused.length) toast.success(tx('espace.form.enregistrer_ok'));
      void qc.invalidateQueries({ queryKey: ['my-transfer-listings'] });
      // L'adresse peut suivre le titre ou la ville : la liste relue donne la nouvelle, l'ancienne n'existe plus
      if (!r.slug || r.slug === slug) void qc.invalidateQueries({ queryKey: ['transfer-own', slug] });
    },
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });

  const wanted = l.transaction === 'wanted';
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const canSubmit = ['draft', 'rejected'].includes(l.status);
  const archived = l.status === 'archived';
  const none = tx('espace.cessions.non_precise');

  return (
    <div className="grid gap-4">
      <BackLink />
      <PageTitle title={tx('espace.cessions.modifier_titre')} subtitle={tx('espace.cessions.modifier_aide')} />
      {l.status === 'rejected' && l.rejectionReason && <p className="rounded-lg bg-danger/5 p-3 text-sm text-ink">{tx('espace.annonces.motif', { motif: l.rejectionReason })}</p>}
      <Form
        saisie={{ nom: 'cession', pour: l.id }}
        enregistreA={enregistre(save)}
        validationErrors={errors}
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!sending) save.mutate(canSubmit);
        }}
      >
        <fieldset disabled={archived} className="grid gap-4 rounded-[var(--radius)] shadow-card bg-card p-4 sm:grid-cols-2 sm:p-5">
          <TextField value={d.title} onChange={(v) => set('title', v)} name="title" isRequired minLength={10} maxLength={120} className="sm:col-span-2">
            <Label>{tx('espace.cessions.champ_titre')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField value={d.description} onChange={(v) => set('description', v)} name="description" isRequired minLength={50} maxLength={6000} className="sm:col-span-2">
            <Label>{tx('espace.cessions.champ_description')}</Label>
            <TextArea rows={7} />
            <FieldError />
          </TextField>
          <FormSelect label={tx('espace.cessions.champ_ville')} value={d.city || null} onChange={(v) => set('city', v)} options={[...new Set([d.city, ...CITIES].filter(Boolean))].map((c) => [c, c])} isRequired name="city" />
          <TextField value={d.district} onChange={(v) => set('district', v)} name="district" maxLength={80}>
            <Label>{tx('espace.cessions.champ_quartier')}</Label>
            <Input />
            <FieldError />
          </TextField>
          {wanted ? (
            <TextField value={d.budgetMax} onChange={(v) => set('budgetMax', v)} name="budgetMax" inputMode="numeric">
              <Label>{tx('espace.cessions.champ_budget')}</Label>
              <Input />
              <FieldError />
            </TextField>
          ) : (
            <>
              <TextField value={d.price} onChange={(v) => set('price', v)} name="price" inputMode="numeric">
                <Label>{tx('espace.cessions.champ_prix')}</Label>
                <Input />
                <FieldError />
              </TextField>
              <div className="flex items-end pb-2">
                <Toggle isSelected={d.priceVisible} onChange={(v) => set('priceVisible', v)}>
                  {tx('espace.cessions.champ_prix_visible')}
                </Toggle>
              </div>
              <FormSelect
                name="revenueRange"
                label={tx('espace.cessions.champ_ca')}
                value={d.revenueRange || null}
                onChange={(v) => set('revenueRange', v === NONE ? '' : v)}
                options={[[NONE, none], ...Object.entries(meta.data?.revenueRanges ?? {})]}
                placeholder={none}
              />
              <TextField value={d.chairs} onChange={(v) => set('chairs', v)} name="chairs" inputMode="numeric">
                <Label>{tx('espace.cessions.champ_fauteuils')}</Label>
                <Input />
                <FieldError />
              </TextField>
              <TextField value={d.yearsActive} onChange={(v) => set('yearsActive', v)} name="yearsActive" inputMode="numeric">
                <Label>{tx('espace.cessions.champ_annees')}</Label>
                <Input />
                <FieldError />
              </TextField>
            </>
          )}
        </fieldset>

        {!archived && (
          <section className="rounded-[var(--radius)] shadow-card bg-card p-4 sm:p-5">
            <h2 className="mb-3 text-base font-bold text-brand-ink">{tx('espace.cessions.photos')}</h2>
            <PhotoManager onBusy={setSending}
              listingId={id}
              endpoint={`/api/transfer/my-listings/${id}`}
              status={l.status}
              photos={l.photoItems ?? l.photos}
              onChanged={() => qc.invalidateQueries({ queryKey: ['transfer-own', slug] })}
            />
          </section>
        )}

        <NotCleared
          refused={refused}
          labels={{
            district: tx('espace.cessions.champ_quartier'),
            price: tx('espace.cessions.champ_prix'),
            'details.budgetMax': tx('espace.cessions.champ_budget'),
            'details.revenueRange': tx('espace.cessions.champ_ca'),
            'details.chairs': tx('espace.cessions.champ_fauteuils'),
            'details.yearsActive': tx('espace.cessions.champ_annees'),
          }}
        />
        {!archived && (
          <div className="sticky bottom-0 -mx-4 flex flex-wrap gap-2 border-t border-line bg-page/95 px-4 py-3 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
            <Button type="submit" isPending={save.isPending || sending} className="flex-1 sm:flex-none">
              {canSubmit ? tx('espace.form.envoyer') : tx('espace.form.enregistrer')}
            </Button>
            {canSubmit && (
              <Button variant="outline" isDisabled={save.isPending || sending} onPress={() => save.mutate(false)}>
                {tx('espace.form.enregistrer')}
              </Button>
            )}
          </div>
        )}
      </Form>
    </div>
  );
}
