import Link from 'next/link';
import { RUBRICS } from '@/lib/rubrics';
import { Logo } from './logo';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-card">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_2fr] lg:px-8">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-sm text-sm text-subtle">L’écosystème dentaire au Maroc. Plateforme marocaine pour s’installer, céder, financer et équiper son cabinet.</p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <div className="col-span-2 sm:col-span-1">
            <h2 className="mb-3 text-sm font-semibold text-ink">Rubriques</h2>
            <ul className="grid grid-cols-3 text-sm text-subtle sm:grid-cols-1 sm:gap-2">
              {RUBRICS.map((r) => (
                <li key={r.key}><Link href={r.href} className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">{r.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold text-ink">Ressources</h2>
            <ul className="grid text-sm text-subtle sm:gap-2">
              <li><Link href="/media/guides" className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">Guides</Link></li>
              <li><Link href="/media" className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">Actualités Wisal</Link></li>
              <li><Link href="/villes" className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">Annonces par ville</Link></li>
              <li><Link href="/candidats" className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">Emploi et stages</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold text-ink">Wisal</h2>
            <ul className="grid text-sm text-subtle sm:gap-2">
              <li><Link href="/mentions-legales" className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">Mentions légales</Link></li>
              <li><Link href="/confidentialite" className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">Confidentialité</Link></li>
              <li><Link href="/conditions" className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">Conditions d’utilisation</Link></li>
              <li><Link href="/cookies" className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">Cookies</Link></li>
              <li><Link href="/cgv" className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-0">Conditions de vente</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[1440px] px-4 py-5 text-xs text-subtle-2 sm:px-6 lg:px-8">© Wisal.ma — édité par ALL MEDICAL SARL AU, Meknès — Tous droits réservés</p>
      </div>
    </footer>
  );
}
