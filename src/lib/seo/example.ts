import type { Metadata } from 'next';

/**
 * Données d'exemple (démo client, `is_example`) : la fiche reste consultable mais n'est jamais indexée
 * (meta robots noindex) ; elle est aussi exclue du plan du site et des flux (RSS, llms-full.txt) côté API et site.
 */
export const EXAMPLE_ROBOTS = { index: false, follow: true } as const;

/** Ajoute `noindex` aux métadonnées d'une fiche marquée « Exemple ». */
export function withExampleRobots(isExample: boolean | undefined, meta: Metadata): Metadata {
  return isExample ? { ...meta, robots: EXAMPLE_ROBOTS } : meta;
}

/** Retire les contenus d'exemple d'un flux public (RSS, llms-full.txt). */
export function withoutExamples<T extends { isExample?: boolean | undefined }>(items: T[]): T[] {
  return items.filter((i) => !i.isExample);
}
