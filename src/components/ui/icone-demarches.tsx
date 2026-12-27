import { ClipboardText } from '@phosphor-icons/react/dist/ssr';

/** Pastille des démarches administratives, de la taille d'une petite `RubricIcon` : ce n'est pas une rubrique (décorative, le nom est à côté). */
export const IconeDemarches = () => (
  <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-[0.75rem] bg-brand-soft text-brand"><ClipboardText size={18} weight="duotone" /></span>
);
