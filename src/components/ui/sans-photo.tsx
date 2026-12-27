import { Camera } from '@phosphor-icons/react/dist/ssr';

/**
 * Contenu sans vraie photo, ou photo retirée : « Photo à venir », la même partout. Ni dessin ni image du genre de produit (27/12/2026) :
 * on pouvait le prendre pour le produit. Remplit son cadre ; dans une vignette, l'icône seule (texte lu).
 */
/** `coinPris` : le bas de l'image porte un bouton (favori) ; dans une carte étroite, le repère remonte pour rester lisible. */
export function SansPhoto({ label, coinPris }: { label: string; coinPris?: boolean }) {
  return (
    <div data-sans-photo="" className="@container h-full w-full bg-brand-soft">
      <div className={`flex h-full flex-col items-center justify-center gap-2 p-2 text-center @max-[8rem]:justify-start @max-[8rem]:pt-5 ${coinPris ? '@min-[8rem]:@max-[14rem]:justify-start @min-[8rem]:@max-[14rem]:gap-1 @min-[8rem]:@max-[14rem]:pt-3' : ''}`}>
        <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-card text-brand shadow-card @min-[8rem]:size-12">
          <Camera weight="duotone" className="size-[1.125rem] @min-[8rem]:size-6" />
        </span>
        <span className="text-sm font-medium text-subtle @max-[8rem]:sr-only">{label}</span>
      </div>
    </div>
  );
}
