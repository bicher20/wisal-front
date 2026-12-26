'use client';

import { Button, Input, TextArea, TextField, toast } from '@heroui/react';
import { enregistre, Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PageTitle } from '@/components/account/account-shell';
import { useAdsTexts } from '@/components/account/my-ads';
import { FormSelect } from '@/components/career/espace/form-bits';
import { NotCleared } from '@/components/publish/not-cleared';
import { PhotoManager, type ServerPhoto } from '@/components/publish/photo-manager';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { ADS_LISTS } from '@/lib/espace/my-ads-texts';
import type { Category } from '@/lib/equip/types';
import { patchClearing } from '@/lib/publish/clear';

export type Resale = {
  id: string;
  slug: string;
  status: string;
  rejectionReason: string | null;
  categoryId: string;
  name: string;
  brand: string | null;
  model: string | null;
  description: string;
  condition: 'used' | 'refurbished';
  basePrice: number | null;
  yearOfPurchase: number | null;
  photos: ServerPhoto[];
};

type Draft = { categoryId: string; name: string; brand: string; model: string; description: string; condition: string; basePrice: string; yearOfPurchase: string };
const toDraft = (r?: Resale): Draft => ({
  categoryId: r?.categoryId ?? '',
  name: r?.name ?? '',
  brand: r?.brand ?? '',
  model: r?.model ?? '',
  description: r?.description ?? '',
  condition: r?.condition ?? 'used',
  basePrice: r?.basePrice != null ? String(r.basePrice) : '',
  yearOfPurchase: r?.yearOfPurchase ? String(r.yearOfPurchase) : '',
});
const int = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(/\s/g, '')));

/**
 * Revendre du matériel (praticien) : une page, deux temps — la description crée un brouillon, puis les photos
 * (2 au moins) et l'envoi en vérification. En modification, tout est sur la même page.
 */
export function ResaleForm({ resale }: { resale?: Resale }) {
  const { tx, dict } = useAdsTexts();
  const qc = useQueryClient();
  const router = useRouter();
  const [d, setD] = useState<Draft>(() => toDraft(resale));
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** Photos en cours d'envoi : le formulaire attend la fin. */
  const [sending, setSending] = useState(false);
  const meta = useQuery({ queryKey: ['equip-meta'], queryFn: () => clientFetch<{ categories: Category[] }>('/api/equip/meta'), staleTime: 3_600_000 });
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const categories: [string, string][] = (meta.data?.categories ?? []).flatMap((c) => (c.children.length ? c.children.map((s) => [s.id, `${c.name} › ${s.name}`] as [string, string]) : [[c.id, c.name] as [string, string]]));
  const conditions = dict.list('espace.reventes.etats', ADS_LISTS['espace.reventes.etats']!).map((i) => [i.value, i.label] as [string, string]);

  const payload = () => ({
    categoryId: d.categoryId,
    name: d.name,
    // Champ vidé : texte vide accepté par l'API, null pour l'année ; l'omettre garderait l'ancienne valeur (A01-16)
    ...(d.brand.trim() || resale?.brand ? { brand: d.brand.trim() } : {}),
    ...(d.model.trim() || resale?.model ? { model: d.model.trim() } : {}),
    description: d.description,
    condition: d.condition,
    ...(int(d.basePrice) !== undefined ? { basePrice: int(d.basePrice) } : {}),
    ...(int(d.yearOfPurchase) !== undefined ? { yearOfPurchase: int(d.yearOfPurchase) } : resale?.yearOfPurchase ? { yearOfPurchase: null } : {}),
  });

  const [refused, setRefused] = useState<string[]>([]);
  const save = useMutation({
    mutationFn: async (submit: boolean) => {
      if (!resale) return { created: (await clientFetch<{ id: string }>('/api/equip/my-resales', { body: payload() })).id, submit, refused: [] };
      const { refused } = await patchClearing(`/api/equip/my-resales/${resale.id}`, payload());
      setRefused(refused);
      if (submit) await clientFetch(`/api/equip/my-resales/${resale.id}/submit`, { method: 'POST' });
      return { created: null, submit, refused };
    },
    onSuccess: (r) => {
      setErrors({});
      void qc.invalidateQueries({ queryKey: ['my-resales'] });
      if (r.created) {
        router.replace(`/espace/reventes/${r.created}`);
        return;
      }
      void qc.invalidateQueries({ queryKey: ['my-resale', resale?.id] });
      if (r.submit) toast.success(tx('espace.form.envoyer_ok'));
      else if (!r.refused.length) toast.success(tx('espace.form.enregistrer_ok'));
    },
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.danger(errorMessage(e));
    },
  });

  const canSubmit = !!resale && ['draft', 'rejected'].includes(resale.status);
  const archived = resale?.status === 'archived';

  return (
    <div className="grid gap-4">
      <Link href="/espace/reventes" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
        <ArrowLeft size={16} aria-hidden /> {tx('espace.form.retour')}
      </Link>
      <PageTitle title={resale ? tx('espace.reventes.modifier_titre') : tx('espace.reventes.nouvelle_titre')} subtitle={tx('espace.reventes.aide')} />
      {resale?.status === 'rejected' && resale.rejectionReason && <p className="rounded-lg bg-danger/5 p-3 text-sm text-ink">{tx('espace.annonces.motif', { motif: resale.rejectionReason })}</p>}
      <Form
        protege={!save.isPending}
      saisie={{ nom: 'revente', pour: resale?.id ?? 'nouvelle' }}
        enregistreA={enregistre(save)}
        validationErrors={errors}
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!sending) save.mutate(canSubmit);
        }}
      >
        <fieldset disabled={archived} className="grid gap-4 rounded-[var(--radius)] shadow-card bg-card p-4 sm:grid-cols-2 sm:p-5">
          <TextField value={d.name} onChange={(v) => set('name', v)} name="name" isRequired minLength={3} maxLength={160} className="sm:col-span-2">
            <Label>{tx('espace.reventes.champ_nom')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <FormSelect label={tx('espace.reventes.champ_categorie')} value={d.categoryId || null} onChange={(v) => set('categoryId', v)} options={categories} isRequired name="categoryId" />
          <FormSelect label={tx('espace.reventes.champ_etat')} value={d.condition || null} onChange={(v) => set('condition', v)} options={conditions} isRequired name="condition" />
          <TextField value={d.brand} onChange={(v) => set('brand', v)} name="brand" maxLength={80}>
            <Label>{tx('espace.reventes.champ_marque')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField value={d.model} onChange={(v) => set('model', v)} name="model" maxLength={80}>
            <Label>{tx('espace.reventes.champ_modele')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField value={d.basePrice} onChange={(v) => set('basePrice', v)} name="basePrice" inputMode="numeric" isRequired>
            <Label>{tx('espace.reventes.champ_prix')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField value={d.yearOfPurchase} onChange={(v) => set('yearOfPurchase', v)} name="yearOfPurchase" inputMode="numeric">
            <Label>{tx('espace.reventes.champ_annee')}</Label>
            <Input />
            <FieldError />
          </TextField>
          <TextField value={d.description} onChange={(v) => set('description', v)} name="description" isRequired minLength={30} maxLength={5000} className="sm:col-span-2">
            <Label>{tx('espace.reventes.champ_description')}</Label>
            <TextArea rows={6} />
            <FieldError />
          </TextField>
        </fieldset>

        {resale && !archived && (
          <section className="rounded-[var(--radius)] shadow-card bg-card p-4 sm:p-5">
            <h2 className="mb-3 text-base font-bold text-brand-ink">{tx('espace.reventes.photos')}</h2>
            <PhotoManager onBusy={setSending} listingId={resale.id} endpoint={`/api/equip/my-resales/${resale.id}`} photos={resale.photos} onChanged={() => qc.invalidateQueries({ queryKey: ['my-resale', resale.id] })} />
          </section>
        )}

        <NotCleared refused={refused} labels={{ yearOfPurchase: tx('espace.reventes.champ_annee') }} />
        {!archived && (
          <div className="sticky bottom-0 -mx-4 flex flex-wrap gap-2 border-t border-line bg-page/95 px-4 py-3 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
            <Button type="submit" isPending={save.isPending || sending} className="flex-1 sm:flex-none">
              {!resale ? tx('espace.reventes.continuer') : canSubmit ? tx('espace.form.envoyer') : tx('espace.form.enregistrer')}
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
