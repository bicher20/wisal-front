'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, TextArea, toast } from '@heroui/react';
import { ArrowLeft, PaperPlaneRight } from '@phosphor-icons/react/dist/ssr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Form } from '@/components/forms/form';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Conversation, Message } from '@/lib/account';
import { LoadFailure } from '@/components/load-failure';
import { pollUnlessRefused } from '@/lib/query-client';
import { clientFetch } from '@/lib/api';
import { errorMessage } from '@/lib/auth';

const time = (d: string) => new Intl.DateTimeFormat('fr-MA', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Africa/Casablanca' }).format(new Date(d));

export function Thread() {
  const { t: tf } = useDictionary();
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [body, setBody] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const q = useQuery({
    queryKey: ['conversation', id],
    refetchInterval: pollUnlessRefused(10_000),
    queryFn: () => clientFetch<{ conversation: Conversation; messages: Message[] }>(`/api/chat/${id}`),
  });
  const send = useMutation({
    mutationFn: () => clientFetch(`/api/chat/${id}/messages`, { body: { body } }),
    onSuccess: () => {
      setBody('');
      void qc.invalidateQueries({ queryKey: ['conversation', id] });
      void qc.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (e) => toast.danger(errorMessage(e)),
  });
  const count = q.data?.messages.length ?? 0;
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
    if (count) void qc.invalidateQueries({ queryKey: ['chat-unread'] });
  }, [count, qc]);

  if (q.isPending) return <div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />;
  if (!q.data) return <LoadFailure error={q.error} onRetry={() => void q.refetch()}>{tf('espace.messages.conversation_introuvable', 'Conversation introuvable.')}</LoadFailure>;
  const closed = q.data.conversation.status === 'closed';
  return (
    <div className="flex flex-col rounded-[var(--radius)] shadow-card bg-card">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Link href="/espace/messages" aria-label={tf('espace.messages.retour_aux_messages', 'Retour aux messages')} className="flex size-10 items-center justify-center rounded-xl hover:bg-page">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="min-w-0 truncate text-lg font-bold text-brand-ink">{q.data.conversation.subject}</h1>
      </div>
      <div className="flex max-h-[60dvh] min-h-64 flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
        {q.data.messages.map((m) => (
          <div key={m.id} className={`max-w-[85%] rounded-full px-4 py-2.5 text-sm ${m.fromStaff ? 'self-start bg-page text-ink' : 'self-end bg-brand text-white'}`}>
            <p className="mb-0.5 text-[11px] font-semibold opacity-75">{m.fromStaff ? tf('espace.messages.equipe_wisal', 'Équipe Wisal') : tf('espace.messages.vous', 'Vous')} · {time(m.createdAt)}</p>
            <p className="whitespace-pre-line">{m.body}</p>
          </div>
        ))}
        <div ref={end} />
      </div>
      {closed ? (
        <p className="border-t border-line px-4 py-3 text-sm text-subtle">{tf('espace.messages.conversation_cloturee_ecrivez_un_nouveau', 'Conversation clôturée. Écrivez un nouveau message si besoin.')}</p>
      ) : (
        <Form
          saisie={{ nom: 'message', pour: id }}
          className="flex flex-wrap items-end gap-2 border-t border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (body.trim()) send.mutate();
          }}
        >
          <TextArea
            aria-label={tf('espace.messages.votre_message', 'Votre message')}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (body.trim()) send.mutate();
              }
            }}
            rows={2}
            maxLength={4000}
            placeholder={tf('espace.messages.ecrire_un_message', 'Écrire un message…')}
            className="flex-1"
          />
          <Button type="submit" isIconOnly aria-label={tf('espace.messages.envoyer', 'Envoyer')} isPending={send.isPending} isDisabled={!body.trim()} className="size-11 bg-brand text-white">
            <PaperPlaneRight size={20} />
          </Button>
        </Form>
      )}
    </div>
  );
}
