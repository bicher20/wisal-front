'use client';

import { I18nProvider } from '@heroui/react';

/** Champs numériques au format français (espace comme séparateur de milliers, virgule décimale), comme le reste du site. */
export function FrLocale({ children }: { children: React.ReactNode }) {
  return <I18nProvider locale="fr-FR">{children}</I18nProvider>;
}
