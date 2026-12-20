import { Briefcase, Buildings, ChartLineUp, Flask, GraduationCap, Hammer, Handshake, Newspaper, Package, PencilRuler, Student, Tooth } from '@phosphor-icons/react/dist/ssr';
import type { CSSProperties } from 'react';

/** Icône de chaque rubrique (une seule famille : Phosphor). */
export const RUBRIC_ICONS: Record<string, typeof Buildings> = {
  immo: Buildings,
  transfer: Handshake,
  finance: ChartLineUp,
  equip: Tooth,
  career: Briefcase,
  academy: GraduationCap,
  design: PencilRuler,
  build: Hammer,
  supply: Package,
  campus: Student,
  lab: Flask,
  media: Newspaper,
};

/** Ton doux d'une rubrique (jetons `--tone-<clé>` de globals.css, définis une fois) : couleur et fond clair. */
export function rubricTone(key: string): CSSProperties {
  const k = key in RUBRIC_ICONS ? key : 'immo';
  return { color: `var(--tone-${k})`, backgroundColor: `var(--tone-${k}-soft)` };
}
/** Couleur seule du ton (petit texte, étiquette de catégorie). */
export const rubricInk = (key: string): CSSProperties => ({ color: `var(--tone-${key in RUBRIC_ICONS ? key : 'immo'})` });

/** Pastille d'icône aux coins arrondis sur le ton de la rubrique (décorative : le nom de la rubrique est à côté). */
export function RubricIcon({ rubric, size = 'md', className = '' }: { rubric: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const Icon = RUBRIC_ICONS[rubric];
  // Lien de menu libre (pas une rubrique) : pas d'icône plutôt qu'une icône trompeuse
  if (!Icon) return null;
  const box = size === 'lg' ? 'size-14 rounded-[1.125rem]' : size === 'md' ? 'size-12 rounded-[0.875rem]' : 'size-9 rounded-[0.75rem]';
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center ${box} ${className}`} style={rubricTone(rubric)}>
      <Icon size={size === 'lg' ? 26 : size === 'md' ? 24 : 18} weight="duotone" />
    </span>
  );
}
