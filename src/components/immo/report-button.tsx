'use client';

import { Button, Description, Label, Modal, Radio, RadioGroup, TextArea, TextField, toast } from '@heroui/react';
import { Flag } from '@phosphor-icons/react/dist/ssr';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { useDictionary } from '@/lib/content/use-dictionary';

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
  // Motifs modifiables (et masquables) dans l'admin : Libellés et listes > Listes d’options
  const { list } = useDictionary();
  const REASONS = list('option.motif_signalement', REASONS_DEFAULT.map(([value, label]) => ({ value, label }))).map((i) => [i.value, i.label] as [string, string]);
  const [reason, setReason] = useState(() => (REASONS.some(([v]) => v === 'wrong_info') ? 'wrong_info' : (REASONS[0]?.[0] ?? 'other')));
  const [details, setDetails] = useState('');
  const send = useMutation({
    mutationFn: () => clientFetch(`/api/immo/listings/${listingId}/report`, { body: { reason, details: details || undefined } }),
    onSuccess: () => toast.success('Merci, l’équipe Wisal va vérifier cette annonce.'),
    onError: (e) => toast.danger(e instanceof ApiError ? e.message : 'Envoi impossible. Réessayez.'),
  });
  return (
    <Modal>
      <Button variant="ghost" size="sm" className="text-subtle">
        <Flag size={16} aria-hidden /> Signaler l’annonce
      </Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[440px]">
            {({ close }) => (
              <>
                <Modal.CloseTrigger aria-label="Fermer" />
                <Modal.Header>
                  <Modal.Heading>Signaler cette annonce</Modal.Heading>
                </Modal.Header>
                <Modal.Body className="flex flex-col gap-4">
                  <RadioGroup value={reason} onChange={setReason} name="reason">
                    <Label>Motif</Label>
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
                    <Label>Précisions (facultatif)</Label>
                    <TextArea rows={3} />
                    <Description>Aucune donnée personnelle n’est transmise à l’annonceur.</Description>
                  </TextField>
                </Modal.Body>
                <Modal.Footer>
                  <Button variant="secondary" slot="close">Annuler</Button>
                  <Button isPending={send.isPending} onPress={() => send.mutate(undefined, { onSuccess: close })} className="bg-brand text-white">
                    Envoyer
                  </Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
