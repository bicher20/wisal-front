import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Providers } from '@/components/providers';
import { env } from '@/lib/env';
import { JsonLd, organizationLd, websiteLd } from '@/lib/seo/jsonld';
import { SITE } from '@/lib/seo/site';
import './globals.css';

// Polices auto-hébergées (aucun appel à Google Fonts)
const figtree = localFont({
  src: [
    { path: '../fonts/figtree-latin-wght-normal.woff2', weight: '300 900' },
    { path: '../fonts/figtree-latin-ext-wght-normal.woff2', weight: '300 900' },
  ],
  variable: '--font-figtree',
  display: 'swap',
});
// Lexend : police du logo Wisal.ma, utilisée pour les titres
const lexend = localFont({
  src: [
    { path: '../fonts/lexend-latin-wght-normal.woff2', weight: '100 900' },
    { path: '../fonts/lexend-latin-ext-wght-normal.woff2', weight: '100 900' },
  ],
  variable: '--font-lexend',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: 'Wisal.ma — L’écosystème dentaire au Maroc', template: '%s | Wisal.ma' },
  description: 'Locaux pour cabinet, cession, financement et équipement dentaire au Maroc : annonces vérifiées et accompagnement par l’équipe Wisal.',
  applicationName: SITE.name,
  publisher: SITE.publisher.legalName,
  openGraph: { siteName: 'Wisal.ma', locale: 'fr_MA', type: 'website' },
  twitter: { card: 'summary_large_image' },
  alternates: { types: { 'application/rss+xml': [{ url: '/media/rss.xml', title: 'Actualités Wisal' }] } },
};

export const viewport: Viewport = { themeColor: '#054a87' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${figtree.variable} ${lexend.variable}`}>
      <body className="min-h-dvh flex flex-col">
        {/* Entité Wisal.ma (éditeur ALL MEDICAL SARL AU) et site : reliées par @id aux données des autres pages */}
        <JsonLd data={[organizationLd(), websiteLd()]} />
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">
          Aller au contenu
        </a>
        <Providers>
          <SiteHeader />
          <main id="contenu" className="min-h-[calc(100dvh-4rem)] flex-1">
            {children}
          </main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
