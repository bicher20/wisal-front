'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { useDestination } from '@/lib/cabinet/entree';

/** Lien « Mon projet de cabinet » de l'en-tête : le projet en cours s'il est connu, sinon /mon-projet, qui mène au bon endroit. */
export function LienMonProjet({ href, ...rest }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  return <Link href={useDestination(href)} {...rest} />;
}
