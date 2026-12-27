'use client';

import { Form as HeroForm } from '@heroui/react';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';
import { focusFirstError } from '@/lib/first-error';
import { chooseVersion, inputId, restoreInput, settleInput, trackInput, type Restored, type Saisie } from '@/lib/kept-input';
import { useMe } from '@/lib/session';
import { useSortieProtegee } from '@/lib/sortie-protegee';
import { ChoixVersions } from './choix-versions';

/**
 * Formulaire du site : après un refus (API ou contrôle local), la personne est amenée au premier champ en erreur, qui est
 * souvent hors de l'écran sur un téléphone. À utiliser à la place de celui de HeroUI dès qu'il y a `validationErrors`.
 * Chaque nouvel objet `validationErrors` non vide compte pour un refus : le garder dans un état ou un `useMemo`, jamais
 * le calculer à chaque affichage (le focus serait repris pendant la saisie).
 *
 * `saisie` : ce que remplit le formulaire, et pour qui. Si la session finit pendant la saisie, la même personne la retrouve
 * en se reconnectant (src/lib/kept-input.ts). À donner à tout formulaire rempli avec un compte, jamais à une connexion.
 * `enregistreA` : pour un formulaire qui reste affiché après un enregistrement réussi, l'heure de cet envoi
 * (`enregistre(mutation)`) ; ce qui a été enregistré n'est plus gardé.
 * `protege` : long formulaire ; une question est posée avant de quitter la page si la saisie n'est pas enregistrée. À lever
 * pendant l'envoi, et après s'il remplace le formulaire (`protege={!envoi.isPending && !envoi.isSuccess}`).
 */
export function Form({ validationErrors, saisie, enregistreA, protege = false, children, ...rest }: Omit<ComponentProps<typeof HeroForm>, 'ref' | 'children'> & { children?: ReactNode; saisie?: Saisie; enregistreA?: number | undefined; protege?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (ref.current && validationErrors && Object.values(validationErrors).some(Boolean)) focusFirstError(ref.current);
  }, [validationErrors]);
  useSortieProtegee(ref, protege);
  return (
    <HeroForm {...rest} {...(validationErrors ? { validationErrors } : {})} ref={ref}>
      {saisie && <SaisieGardee form={ref} nom={saisie.nom} pour={saisie.pour} savedAt={enregistreA} />}
      {children}
    </HeroForm>
  );
}

/** Heure d'envoi d'un enregistrement réussi, pour `enregistreA`. */
export const enregistre = (m: { isSuccess: boolean; submittedAt: number }) => (m.isSuccess ? m.submittedAt : undefined);

/** Suit la saisie, la remet après une reconnexion de la même personne, et dit ce qui est à refaire. */
function SaisieGardee({ form, nom, pour, savedAt }: { form: RefObject<HTMLFormElement | null>; savedAt: number | undefined } & Saisie) {
  const { t: tf } = useDictionary();
  const { data: me } = useMe();
  const account = me?.id;
  const [back, setBack] = useState<(Restored & { at: number }) | null>(null);
  useEffect(() => (form.current ? trackInput(form.current, inputId({ nom, pour })) : undefined), [form, nom, pour]);
  useEffect(() => {
    if (account && form.current) void restoreInput(form.current, account, (r) => setBack({ ...r, at: Date.now() }));
  }, [account, form, nom, pour]);
  useEffect(() => {
    if (savedAt && form.current) settleInput(form.current, savedAt);
  }, [savedAt, form]);
  // Enregistrée depuis : le message n'a plus d'objet
  if (!back || (savedAt && savedAt >= back.at)) return null;
  const choose = (key: string, mine: boolean) => {
    if (form.current) chooseVersion(form.current, key, mine);
    setBack((b) => b && { ...b, conflicts: b.conflicts.filter((c) => c.key !== key) });
  };
  return (
    <>
    <p role="status" className={`col-span-full w-full rounded-xl p-3 text-sm ${back.missing.length ? 'bg-danger/5 text-danger' : 'bg-brand-soft text-brand-ink'}`}>
      {back.missing.length
        ? tf('site.commun.saisie_incomplete', 'Votre session avait expiré. Une partie de votre saisie n’a pas pu revenir : {champs}. Complétez-la avant d’envoyer.', { champs: back.missing.map((m) => m || tf('site.commun.saisie_autre_champ', 'un autre champ')).join(', ') })
        : back.restored
          ? tf('site.commun.saisie_retrouvee', 'Votre session avait expiré : votre saisie est revenue. Vérifiez-la avant d’envoyer.')
          : tf('site.commun.session_avait_expire', 'Votre session avait expiré.')}
      {back.files && <> {tf('site.commun.saisie_retrouvee_fichiers', 'Les fichiers sont à choisir de nouveau.')}</>}
      {back.consents && <> {tf('site.commun.saisie_retrouvee_accords', 'Vos accords sont à donner de nouveau : ce choix vous appartient.')}</>}
    </p>
    <ChoixVersions items={back.conflicts} onChoose={choose} />
    </>
  );
}

/**
 * État d'un formulaire que ses champs affichés ne disent pas en entier (dents de deux dentitions, lignes ajoutées, liste
 * choisie par recherche) : gardé et remis d'un bloc. `nom` : libellé dit à la personne s'il ne revient pas. `choix` : réponse à
 * une question, pas une valeur déjà enregistrée ; il n'y a donc jamais deux versions à départager.
 */
export function GroupeGarde<T>({ nom, value, onChange, choix, children }: { nom: string; value: T; onChange: (v: T) => void; choix?: boolean; children: ReactNode }) {
  return (
    <div data-garde-groupe="" className="contents">
      <input data-garde={choix ? 'choix' : ''} aria-hidden aria-label={nom} tabIndex={-1} className="hidden" value={JSON.stringify(value)} onChange={(e) => onChange(JSON.parse(e.target.value) as T)} />
      {children}
    </div>
  );
}

/** Message d'un champ qui n'affiche pas le sien (liste, groupe de cases) : à placer juste après ce champ. Rien sans message. */
export function ErreurChamp({ children }: { children?: string | null | undefined }) {
  if (!children) return null;
  return <p data-erreur role="alert" className="mt-1 text-sm text-danger">{children}</p>;
}
