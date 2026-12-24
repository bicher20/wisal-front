'use client';

import { Form as HeroForm } from '@heroui/react';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';
import { focusFirstError } from '@/lib/first-error';
import { restoreInput, trackInput } from '@/lib/kept-input';
import { useMe } from '@/lib/session';

/**
 * Formulaire du site : après un refus (API ou contrôle local), la personne est amenée au premier champ en erreur, qui est
 * souvent hors de l'écran sur un téléphone. À utiliser à la place de celui de HeroUI dès qu'il y a `validationErrors`.
 * Chaque nouvel objet `validationErrors` non vide compte pour un refus : le garder dans un état ou un `useMemo`, jamais
 * le calculer à chaque affichage (le focus serait repris pendant la saisie).
 *
 * `saisie` : nom du formulaire dans le site. Si la session finit pendant la saisie, la même personne la retrouve en se
 * reconnectant (src/lib/kept-input.ts). À donner à tout formulaire rempli avec un compte, jamais à une connexion.
 */
export function Form({ validationErrors, saisie, children, ...rest }: Omit<ComponentProps<typeof HeroForm>, 'ref' | 'children'> & { children?: ReactNode; saisie?: string }) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (ref.current && validationErrors && Object.values(validationErrors).some(Boolean)) focusFirstError(ref.current);
  }, [validationErrors]);
  return (
    <HeroForm {...rest} {...(validationErrors ? { validationErrors } : {})} ref={ref}>
      {saisie && <SaisieGardee form={ref} id={saisie} />}
      {children}
    </HeroForm>
  );
}

/** Suit la saisie, la remet après une reconnexion de la même personne, et le dit. */
function SaisieGardee({ form, id }: { form: RefObject<HTMLFormElement | null>; id: string }) {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const account = me?.id;
  const [back, setBack] = useState<{ files: boolean } | null>(null);
  useEffect(() => (form.current ? trackInput(form.current, id) : undefined), [form, id]);
  useEffect(() => {
    if (account && form.current) void restoreInput(form.current, id, account).then((r) => r && setBack(r));
  }, [account, form, id]);
  if (!back) return null;
  return (
    <p role="status" className="col-span-full w-full rounded-xl bg-brand-soft p-3 text-sm text-brand-ink">
      {tf('site.commun.saisie_retrouvee', 'Votre session avait expiré : votre saisie est revenue. Vérifiez-la avant d’envoyer.')}
      {back.files && <> {tf('site.commun.saisie_retrouvee_fichiers', 'Les fichiers sont à choisir de nouveau.')}</>}
    </p>
  );
}

/** Message d'un champ qui n'affiche pas le sien (liste, groupe de cases) : à placer juste après ce champ. Rien sans message. */
export function ErreurChamp({ children }: { children?: string | null | undefined }) {
  if (!children) return null;
  return <p data-erreur role="alert" className="mt-1 text-sm text-danger">{children}</p>;
}
