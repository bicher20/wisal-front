'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { useProjetAdresse } from '@/lib/cabinet/adresse';
import { avecProjet } from '@/lib/cabinet/etapes';

/** Lien qui transmet le projet de l'adresse (`?projet=`) à la page suivante. */
export function LienProjet({ href, ...rest }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  return <Link href={avecProjet(href, useProjetAdresse())} {...rest} />;
}
