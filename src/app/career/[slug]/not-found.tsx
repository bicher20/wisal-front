import { Introuvable } from '@/components/introuvable';

/** Repli si l'API n'a pas répondu au proxy : la fiche elle-même ne trouve pas l'annonce. */
export default function NotFound() {
  return <Introuvable cas="annonce" />;
}
