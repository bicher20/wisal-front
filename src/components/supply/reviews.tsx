'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { Star } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { errorMessage } from '@/lib/auth';
import { supplyFetch } from '@/lib/supply/client';
import { useViewerProduct } from './buy-box';
import { onRadioKeys, radioTab } from '@/lib/radio-keys';

/** Formulaire d'avis : affiché seulement aux acheteurs dont la commande a été livrée (règle vérifiée par l'API). */
export function ReviewForm({ slug }: { slug: string }) {
  const { t: tf } = useDictionary();
  const viewer = useViewerProduct(slug);
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [done, setDone] = useState(false);
  const m = useMutation({
    mutationFn: () => supplyFetch(`/api/supply/products/${encodeURIComponent(slug)}/reviews`, { body: { rating, comment: comment.trim() || undefined } }),
    onSuccess: () => {
      setDone(true);
      toast.success(tf('site.fournitures.merci_votre_avis_est_publie', 'Merci, votre avis est publié.'));
      void viewer.refetch();
      router.refresh();
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  if (done || !viewer.data?.canReview) return null;
  return (
    <Form
      saisie={{ nom: 'avis', pour: slug }}
      className="mt-4 rounded-xl border border-line bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (rating) m.mutate();
      }}
    >
      <p className="font-semibold text-ink">{tf('site.fournitures.vous_avez_recu_ce_produit_donnez_votre', 'Vous avez reçu ce produit : donnez votre avis')}</p>
      <div role="radiogroup" onKeyDown={onRadioKeys} aria-label={tf('site.fournitures.note_sur_5', 'Note sur 5')} className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} tabIndex={radioTab(rating === n, n - 1, rating > 0)} aria-label={tf('site.fournitures.n_sur_5', '{n} sur 5', { n })} onClick={() => setRating(n)} className="flex size-11 items-center justify-center rounded-lg text-navy hover:bg-page">
            <Star size={24} weight={n <= rating ? 'fill' : 'regular'} aria-hidden />
          </button>
        ))}
      </div>
      <TextField value={comment} onChange={setComment} maxLength={1000} className="mt-2">
        <Label className="text-sm text-subtle">{tf('site.fournitures.commentaire_facultatif', 'Commentaire (facultatif)')}</Label>
        <TextArea rows={3} />
      </TextField>
      <Button type="submit" isDisabled={!rating} isPending={m.isPending} className="mt-3 h-11 bg-brand font-semibold text-white">
        {tf('site.fournitures.publier_mon_avis', 'Publier mon avis')}</Button>
    </Form>
  );
}
