import { Camera } from '@phosphor-icons/react/dist/ssr';

/** Photo absente ou effacée du stockage : repère neutre, sans dessin, qui remplit son cadre (parent en position relative) (A05-9). */
export const PHOTO_ABSENTE = (
  <span aria-hidden data-photo-absente="" className="absolute inset-0 flex items-center justify-center bg-page text-subtle-2">
    <Camera size={24} weight="duotone" />
  </span>
);
