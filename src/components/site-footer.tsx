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
          <div>
            <h2 className="mb-3 text-sm font-semibold text-ink">Rubriques</h2>
            <ul className="grid gap-2 text-sm text-subtle">
              {RUBRICS.slice(0, 6).map((r) => (
                <li key={r.key}><Link href={r.href} className="hover:text-ink">{r.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold text-ink">Ressources</h2>
            <ul className="grid gap-2 text-sm text-subtle">
              <li><Link href="/media/guides" className="hover:text-ink">Guides</Link></li>
              <li><Link href="/media" className="hover:text-ink">Wisal Media</Link></li>
              <li><Link href="/immo/barometre" className="hover:text-ink">Baromètre des prix</Link></li>
              <li><Link href="/faq" className="hover:text-ink">Questions fréquentes</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold text-ink">Wisal</h2>
            <ul className="grid gap-2 text-sm text-subtle">
              <li><Link href="/mentions-legales" className="hover:text-ink">Mentions légales</Link></li>
              <li><Link href="/confidentialite" className="hover:text-ink">Confidentialité</Link></li>
              <li><Link href="/conditions" className="hover:text-ink">Conditions d’utilisation</Link></li>
              <li><Link href="/cookies" className="hover:text-ink">Cookies</Link></li>
              <li><Link href="/cgv" className="hover:text-ink">Conditions de vente</Link></li>
              <li><Link href="/contact" className="hover:text-ink">Contact</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[1440px] px-4 py-5 text-xs text-subtle-2 sm:px-6 lg:px-8">© Wisal.ma — Tous droits réservés</p>
      </div>
    </footer>
  );
}
