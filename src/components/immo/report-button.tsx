'use client';

import { Button, Description, Modal, Radio, RadioGroup, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { Flag } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useSendKey } from '@/lib/send-key';

// @dictionnaire option.motif_signalement
const REASONS_DEFAULT: [string, string][] = [
  ['fraud', 'Arnaque ou annonce suspecte'],
  ['wrong_info', 'Informations erronées'],
  ['already_rented', 'Bien déjà loué ou vendu'],
  ['duplicate', 'Annonce en double'],
  ['inappropriate', 'Contenu inapproprié'],
  ['other', 'Autre'],
];

/** Signalement d'une annonce (ouvert aux visiteurs) : arrive dans la file de modération de l'équipe. */
export function ReportButton({ listingId }: { listingId: string }) {
  const { t: tf } = useDictionary();
  // Motifs modifiables (et masquables) dans l'admin : Libellés et listes > Listes d’options
  const { list } = useDictionary();
  const REASONS = list('option.motif_signalement', REASONS_DEFAULT.map(([value, label]) => ({ value, label }))).map((i) => [i.value, i.label] as [string, string]);
  const [reason, setReason] = useState(() => (REASONS.some(([v]) => v === 'wrong_info') ? 'wrong_info' : (REASONS[0]?.[0] ?? 'other')));
  const [details, setDetails] = useState('');
  const sendKey = useSendKey();
  const send = useMutation({
    mutationFn: () => {
      const body = { reason, details: details || undefined };
      return clientFetch(`/api/immo/listings/${listingId}/report`, { body, key: sendKey.keyFor(body) });
    },
    onSuccess: () => {
      sendKey.forget();
      toast.success(tf('site.immo.merci_l_equipe_wisal_va_verifier_cette', 'Merci, l’équipe Wisal va vérifier cette annonce.'));
    },
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : tf('site.immo.envoi_impossible_reessayez', 'Envoi impossible. Réessayez.')),
  });
  return (
    <Modal>
      <Button variant="ghost" size="sm" className="text-subtle">
        <Flag size={16} aria-hidden />{' ' + tf('site.immo.signaler_l_annonce', 'Signaler l’annonce')}</Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[440px]">
            {({ close }) => (
              <>
                <Modal.CloseTrigger aria-label={tf('site.immo.fermer', 'Fermer')} />
                <Modal.Header>
                  <Modal.Heading>{tf('site.immo.signaler_cette_annonce', 'Signaler cette annonce')}</Modal.Heading>
                </Modal.Header>
                <Modal.Body>
                  <Form saisie={{ nom: 'signalement', pour: listingId }} onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-4">
                  <RadioGroup value={reason} onChange={setReason} name="reason">
                    <Label>{tf('site.immo.motif', 'Motif')}</Label>
                    {REASONS.map(([v, l]) => (
                      <Radio key={v} value={v}>
                        <Radio.Content>
                          <Radio.Control>
                            <Radio.Indicator />
                          </Radio.Control>
                          {l}
                        </Radio.Content>
                      </Radio>
                    ))}
                  </RadioGroup>
                  <TextField value={details} onChange={setDetails} maxLength={1000}>
                    <Label>{tf('site.immo.precisions_facultatif', 'Précisions (facultatif)')}</Label>
                    <TextArea rows={3} />
                    <Description>{tf('site.immo.aucune_donnee_personnelle_n_est', 'Aucune donnée personnelle n’est transmise à l’annonceur.')}</Description>
                  </TextField>
                  </Form>
                </Modal.Body>
                <Modal.Footer>
                  <Button variant="secondary" slot="close">{tf('site.immo.annuler', 'Annuler')}</Button>
                  <Button isPending={send.isPending} onPress={() => send.mutate(undefined, { onSuccess: close })} className="bg-brand text-white">
                    {tf('site.immo.envoyer', 'Envoyer')}</Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
