'use client';

import { createContext, useContext } from 'react';
import type { SiteInfo } from './types';

const SiteInfoContext = createContext<SiteInfo | null>(null);

/** Infos de l'éditeur et du contact, lues par le serveur dans la mise en page racine et transmises aux écrans du navigateur. */
export function SiteInfoProvider({ value, children }: { value: SiteInfo | null; children: React.ReactNode }) {
  return <SiteInfoContext.Provider value={value}>{children}</SiteInfoContext.Provider>;
}

export const useSiteInfo = () => useContext(SiteInfoContext);
