/** Familles du catalogue Équipement dessinées dans `public/illustrations/materiel` (une sous-famille reprend le dessin de sa famille). */
const FAMILLES = ['fauteuils', 'radiologie', 'sterilisation', 'numerique', 'mobilier', 'aspiration-compresseurs', 'instruments-rotatifs'];
const dessinDe = (famille?: string | null) => FAMILLES.find((f) => famille === f || famille?.startsWith(`${f}-`)) ?? 'autre';

/** Produit sans photo (ou photo retirée) : dessin de sa famille et mention « Photo à venir », au lieu d'un cadre vide. */
export function SansPhoto({ famille, label }: { famille?: string | null | undefined; label: string }) {
  const dessin = famille === 'fourniture' ? famille : dessinDe(famille);
  return (
    <div data-dessin={dessin} className="flex h-full flex-col items-center justify-end bg-cover bg-center pb-2.5" style={{ backgroundImage: `url(/illustrations/materiel/${dessin}.svg)` }}>
      <span className="rounded-full bg-card/90 px-2.5 py-0.5 text-xs font-semibold text-subtle">{label}</span>
    </div>
  );
}
