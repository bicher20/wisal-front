'use client';

import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { TYPE } from '@/lib/cabinet/textes';
import { KINDS } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';

/** Pas encore de projet : les quatre points de départ. Un choix ouvre directement le deuxième écran de la création. */
export function InvitationProjet() {
  const { t: tf, tm } = useDictionary();
  return (
    <section aria-labelledby="invitation-projet" className="rounded-[var(--radius)] bg-card p-5 shadow-card sm:p-7">
      <h2 id="invitation-projet" className="text-xl font-bold text-brand-ink">{tf('projet.invitation.titre', 'Un projet de cabinet, un seul endroit pour avancer')}</h2>
      <p className="mt-1.5 max-w-2xl text-subtle">{tf('projet.invitation.texte', 'Choisissez votre situation. Vous obtenez vos étapes, la prochaine chose à faire, et toutes vos demandes au même endroit.')}</p>
      <ul className="mt-5 grid gap-x-6 border-t border-line sm:grid-cols-2">
        {KINDS.map((k) => (
          <li key={k} className="border-b border-line last:border-b-0 sm:nth-last-2:border-b-0">
            <Link href={`/espace/projets/nouveau?type=${k}`} className="group flex min-h-16 items-center justify-between gap-3 py-3">
              <span>
                <span className="block font-semibold text-brand-ink group-hover:underline">{tm(TYPE[k].nom)}</span>
                <span className="block text-sm text-subtle">{tm(TYPE[k].aide)}</span>
              </span>
              <ArrowRight size={18} aria-hidden className="shrink-0 text-brand" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
