'use client';

import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useSiteInfo } from '@/lib/site/context';
import { contextFromPath, floatingVisible, pageTitle, whatsappHref } from '@/lib/site/whatsapp';
import { useFreeSpot } from './use-free-spot';
import { WhatsAppGlyph } from './whatsapp-glyph';

/**
 * Bouton WhatsApp flottant (décision du 21/12/2026, benchmark Avito / Jumia / Doctolib Maroc) : discret, en bas à droite,
 * remonté au-dessus des barres d'action mobiles (globals.css, attribut data-bottom-bar). Simple lien wa.me : aucun script
 * tiers, aucun cookie. Message prérempli selon la page (fiche : titre et lien ; commande : référence), calculé au clic
 * pour citer la page réellement affichée. Numéro, messages, pages et activation : Paramètres › Société et contact.
 * Absent des formulaires et des parcours (TASK_PATHS) ; ailleurs, il s'efface dès qu'il gênerait (use-free-spot).
 */
export function WhatsAppButton() {
  const info = useSiteInfo();
  const pathname = usePathname() ?? '/';
  const { t: tf } = useDictionary();
  const wa = info?.whatsapp;
  const ref = useRef<HTMLAnchorElement>(null);
  const shown = !!wa && floatingVisible(wa, pathname);
  const free = useFreeSpot(ref, shown, pathname);
  if (!wa || !shown) return null;
  const current = () => {
    const ctx = contextFromPath(location.pathname, location.search);
    return whatsappHref(wa, { ...ctx, titre: ctx.kind === 'listing' ? pageTitle(document) : undefined, lien: location.origin + location.pathname });
  };
  const label = tf('site.whatsapp.bouton', 'Écrire à l’équipe Wisal sur WhatsApp');
  return (
    <a
      ref={ref}
      data-free={free}
      href={whatsappHref(wa, { kind: 'page' })}
      onClick={(e) => {
        e.currentTarget.href = current();
      }}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      data-e2e="whatsapp-flottant"
      className="wa-fab fixed right-4 z-40 flex size-12 items-center justify-center rounded-full bg-[#25D366] text-[#0b3d1f] shadow-float lg:size-14 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <WhatsAppGlyph size={26} />
    </a>
  );
}
