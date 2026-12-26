import { toast } from '@heroui/react';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { clientFetch } from './api';
import { errorMessage } from './auth';
import { useSendKey } from './send-key';

/**
 * Champ de message d'une conversation (messagerie, bon de laboratoire), envoyé par le bouton ou la touche Entrée.
 * Un envoi à la fois : la touche Entrée ne passe pas par le bouton occupé, répétée elle partait deux fois. Ce qui est écrit pendant
 * l'envoi reste dans le champ : seul le texte parti en est retiré. Réponse perdue, puis même texte renvoyé : même clé, un seul message.
 * Champ vidé entre-temps : la personne a renoncé (ou a vu son message arrivé), le même texte écrit plus tard est un nouveau message.
 */
export function useMessageBox(path: string, onSent: () => void) {
  const [body, setText] = useState('');
  const sending = useRef(false);
  const sendKey = useSendKey();
  const setBody = (text: string) => {
    if (!text.trim() && !sending.current) sendKey.forget();
    setText(text);
  };
  const mutation = useMutation({
    mutationFn: (text: string) => clientFetch(path, { body: { body: text }, key: sendKey.keyFor(text) }),
    onSuccess: (_r, text) => {
      sendKey.forget();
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
