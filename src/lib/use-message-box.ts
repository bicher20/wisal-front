import { toast } from '@heroui/react';
import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { clientFetch } from './api';
import { errorMessage } from './auth';

/**
 * Champ de message d'une conversation (messagerie, bon de laboratoire), envoyé par le bouton ou la touche Entrée.
 * Un envoi à la fois : la touche Entrée ne passe pas par le bouton occupé, répétée elle partait deux fois. Ce qui est écrit pendant
 * l'envoi reste dans le champ : seul le texte parti en est retiré.
 */
export function useMessageBox(path: string, onSent: () => void) {
  const [body, setBody] = useState('');
  const sending = useRef(false);
  const mutation = useMutation({
    mutationFn: (text: string) => clientFetch(path, { body: { body: text } }),
    onSuccess: (_r, text) => {
      setBody((typed) => (typed.startsWith(text) ? typed.slice(text.length).trimStart() : typed));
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
