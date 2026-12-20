import Link from 'next/link';
import { dictTools } from '@/lib/content/shared';
import { getMenus } from '@/lib/content/menus';
import { Logo } from './logo';

/** Pied de page : colonnes et liens (Contenus > Menus > Pied de page), phrase et mention (Contenus > Libellés et listes). */
export async function SiteFooter() {
  const { footer, dictionary } = await getMenus();
  const { t } = dictTools(dictionary);
  return (
    <footer className="mt-20 rounded-t-[2.25rem] bg-card">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_2fr] lg:px-8">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-sm text-[0.9375rem] leading-relaxed text-subtle">{t('footer.tagline', 'L’écosystème dentaire au Maroc. Plateforme marocaine pour s’installer, céder, financer et équiper son cabinet.')}</p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-4">
          {footer.map((col, i) => {
            // Colonne longue (la liste des rubriques) : 3 colonnes de liens sur mobile, 2 sur grand écran (pied de page moins haut)
            const wide = i === 0 && col.children.length > 6;
            return (
              <div key={col.key} className={wide ? 'col-span-2 sm:col-span-1 lg:col-span-2' : undefined}>
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-brand">{col.label}</h2>
                <ul className={wide ? 'grid grid-cols-3 text-[0.9375rem] text-brand-ink sm:grid-cols-1 sm:gap-2 lg:grid-cols-2 lg:gap-x-8' : 'grid text-[0.9375rem] text-brand-ink sm:gap-2'}>
                  {(col.children.length ? col.children : [col]).map((l) => (
                    <li key={l.key}>
                      <Link href={l.href} className="inline-flex min-h-11 items-center hover:text-brand sm:min-h-0">
                        {l.title ?? l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[1280px] px-4 py-5 text-xs text-subtle-2 sm:px-6 lg:px-8">{t('footer.copyright', '© Wisal.ma — édité par ALL MEDICAL SARL AU, Meknès — Tous droits réservés')}</p>
      </div>
    </footer>
  );
}
