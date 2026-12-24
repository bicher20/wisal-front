import { useState } from 'react';

type Values = Record<string, string>;

/**
 * Champs d'une fiche déjà enregistrée : à l'écran, ce que la personne a tapé, sinon la dernière version lue. `changes` ne rend
 * que ce qu'elle a changé : une valeur modifiée ailleurs entre-temps ne repart jamais avec l'ancienne (V6).
 */
export function useChanges<T extends Values>(read: T) {
  const [typed, setTyped] = useState<Partial<T>>({});
  const values = { ...read, ...typed };
  return {
    values,
    /** Revenue à la valeur lue : ce n'est plus un changement, elle suit de nouveau la dernière lecture. */
    set: <K extends keyof T>(key: K, value: string) => setTyped(({ [key]: _old, ...rest }) => (value === read[key] ? rest : { ...rest, [key]: value }) as Partial<T>),
    changes: () => Object.fromEntries(Object.entries(typed as Values).map(([k, v]) => [k, v.trim()]).filter(([k, v]) => v !== read[k!])) as Partial<T>,
    /** Enregistré : l'écran suit de nouveau la dernière lecture, sauf ce qui a été tapé depuis l'envoi. */
    saved: (sent: Partial<T>) => setTyped((now) => Object.fromEntries(Object.entries(now as Values).filter(([k, v]) => v.trim() !== sent[k])) as Partial<T>),
  };
}
