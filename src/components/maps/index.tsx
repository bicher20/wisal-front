'use client';

import dynamic from 'next/dynamic';

const loading = () => <div className="h-full w-full animate-pulse bg-page" aria-hidden />;

/** Cartes chargées uniquement dans le navigateur (Google Maps et MapLibre n'existent pas côté serveur). */
export const ResultsMap = dynamic(() => import('./results-map'), { ssr: false, loading });
export const PinMap = dynamic(() => import('./pin-map'), { ssr: false, loading });
export const AreaMap = dynamic(() => import('./area-map'), { ssr: false, loading });
export type { PinMapProps } from './pin-map';
