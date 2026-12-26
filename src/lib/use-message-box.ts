import { toast } from '@heroui/react';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { clientFetch } from './api';
import { errorMessage } from './auth';

/** Clé d'envoi ; sans randomUUID (page en http hors localhost), assez d'aléa pour un message. */
const newKey = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * Champ de message d'une conversation (messagerie, bon de laboratoire), envoyé par le bouton ou la touche Entrée.
 * Un envoi à la fois : la touche Entrée ne passe pas par le bouton occupé, répétée elle partait deux fois. Ce qui est écrit pendant
 * l'envoi reste dans le champ : seul le texte parti en est retiré. Réponse perdue, puis même texte renvoyé : même clé, un seul message.
 * Champ vidé entre-temps : la personne a renoncé (ou a vu son message arrivé), le même texte écrit plus tard est un nouveau message.
 */
export function useMessageBox(path: string, onSent: () => void) {
  const [body, setText] = useState('');
  const sending = useRef(false);
  const lost = useRef<{ text: string; key: string } | null>(null);
  const setBody = (text: string) => {
    if (!text.trim() && !sending.current) lost.current = null;
    setText(text);
  };
  const mutation = useMutation({
    mutationFn: (text: string) => {
      if (lost.current?.text !== text) lost.current = { text, key: newKey() };
      return clientFetch(path, { body: { body: text }, key: lost.current.key });
    },
    onSuccess: (_r, text) => {
      lost.current = null;
      setText((typed) => (typed.startsWith(text) ? typed.slice(text.length).trimStart() : typed));
      onSent();
    },
    onError: (e) => toast.danger(errorMessage(e)),
    onSettled: () => {
      sending.current = false;
    },
  });
  const send = () => {
    if (sending.current || !body.trim()) return;
    sending.current = true;
    mutation.mutate(body);
  };
  return { body, setBody, send, isPending: mutation.isPending };
}
