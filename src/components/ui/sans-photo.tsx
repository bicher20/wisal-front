import { Camera } from '@phosphor-icons/react/dist/ssr';

/**
 * Contenu sans vraie photo, ou photo retirée : « Photo à venir », la même partout. Ni dessin ni image du genre de produit (27/12/2026) :
 * on pouvait le prendre pour le produit. Remplit son cadre ; dans une vignette, l'icône seule (texte lu).
 */
export function SansPhoto({ label }: { label: string }) {
  return (
    <div data-sans-photo="" className="@container h-full w-full bg-brand-soft">
      <div className="flex h-full flex-col items-center justify-center gap-2 p-2 text-center @max-[10rem]:justify-start @max-[10rem]:pt-5">
        <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-card text-brand shadow-card @min-[10rem]:size-12">
          <Camera weight="duotone" className="size-[1.125rem] @min-[10rem]:size-6" />
        </span>
        <span className="text-sm font-medium text-subtle @max-[10rem]:sr-only">{label}</span>
      </div>
    </div>
  );
}
