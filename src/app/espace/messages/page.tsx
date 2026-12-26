'use client';

import { StaleNotice } from '@/components/stale-notice';
import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, Input, TextArea, TextField, toast } from '@heroui/react';
import { Form } from '@/components/forms/form';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { EmptyState, PageTitle } from '@/components/account/account-shell';
import type { Conversation } from '@/lib/account';
import { Unavailable } from '@/components/unavailable';
import { pollUnlessRefused } from '@/lib/query-client';
import { clientFetch } from '@/lib/api';
import { errorMessage, fieldErrors } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { useSendKey } from '@/lib/send-key';

export default function Messages() {
  const { t: tf } = useDictionary();
  const [composing, setComposing] = useState(false);
  const q = useQuery({ queryKey: ['conversations'], refetchInterval: pollUnlessRefused(30_000), queryFn: () => clientFetch<{ items: Conversation[] }>('/api/chat') });
  return (
    <>
      <PageTitle
        title={tf('espace.messages.messages', 'Messages')}
        subtitle={tf('espace.messages.echangez_avec_l_equipe_wisal_questions', 'Échangez avec l’équipe Wisal : questions, demande de crédits, suivi d’un dossier.')}
        action={!composing && <Button onPress={() => setComposing(true)} className="bg-brand font-semibold text-white">{tf('espace.messages.nouveau_message', 'Nouveau message')}</Button>}
      />
      {composing && <NewConversation onCancel={() => setComposing(false)} />}
      <StaleNotice query={q} />
      {q.isPending ? (
        <div className="h-60 animate-pulse rounded-[var(--radius)] bg-card" />
      ) : !q.data ? (
        <Unavailable onRetry={() => void q.refetch()} />
      ) : q.data.items.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius)] shadow-card bg-card">
          {q.data.items.map((c) => (
            <li key={c.id}>
              <Link href={`/espace/messages/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-page">
                <span className="min-w-0">
                  <span className={`block truncate ${c.userUnread ? 'font-bold text-ink' : 'font-medium text-ink'}`}>{c.subject}</span>
                  <span className="text-xs text-subtle">
                    {formatDate(c.lastMessageAt)}
                    {c.status === 'closed' ? tf('espace.messages.cloturee', ' · Clôturée') : ''}
                  </span>
                </span>
                {c.userUnread > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{c.userUnread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        !composing && <EmptyState title={tf('espace.messages.aucune_conversation', 'Aucune conversation')} text={tf('espace.messages.une_question_ecrivez_a_l_equipe_wisal', 'Une question ? Écrivez à l’équipe Wisal, réponse sous 2 heures ouvrées.')} />
      )}
    </>
  );
}

function NewConversation({ onCancel }: { onCancel: () => void }) {
  const { t: tf } = useDictionary();
  const router = useRouter();
  const qc = useQueryClient();
  const sendKey = useSendKey();
  const create = useMutation({
    mutationFn: (b: { subject: string; body: string }) => clientFetch<{ id: string }>('/api/chat', { body: b, key: sendKey.keyFor(b) }),
    onSuccess: (r) => {
      sendKey.forget();
      void qc.invalidateQueries({ queryKey: ['conversations'] });
      router.push(`/espace/messages/${r.id}`);
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const errors = useMemo(() => fieldErrors(create.error), [create.error]);
  return (
    <Form
      saisie={{ nom: 'nouveau-message', pour: null }}
      validationErrors={errors}
      className="mb-6 flex flex-col gap-4 rounded-[var(--radius)] shadow-card bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        create.mutate({ subject: String(f.get('subject')), body: String(f.get('body')) });
      }}
    >
      <TextField name="subject" isRequired minLength={3} maxLength={120}>
        <Label>{tf('espace.messages.objet', 'Objet')}</Label>
        <Input placeholder={tf('espace.messages.ex_question_sur_une_annonce', 'Ex. : question sur une annonce')} />
        <FieldError />
      </TextField>
      <TextField name="body" isRequired minLength={1} maxLength={4000}>
        <Label>{tf('espace.messages.message', 'Message')}</Label>
        <TextArea rows={4} />
        <FieldError />
      </TextField>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onPress={onCancel}>{tf('espace.messages.annuler', 'Annuler')}</Button>
        <Button type="submit" isPending={create.isPending} className="bg-brand font-semibold text-white">{tf('espace.messages.envoyer', 'Envoyer')}</Button>
      </div>
    </Form>
  );
}
