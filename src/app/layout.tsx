import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Providers } from '@/components/providers';
import { env } from '@/lib/env';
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
const bricolage = localFont({
  src: [
    { path: '../fonts/bricolage-grotesque-latin-wght-normal.woff2', weight: '200 800' },
    { path: '../fonts/bricolage-grotesque-latin-ext-wght-normal.woff2', weight: '200 800' },
  ],
  variable: '--font-bricolage',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: 'Wisal — Tout le dentaire, connecté', template: '%s | Wisal' },
  description: 'Locaux pour cabinet, cession, financement et équipement dentaire au Maroc : annonces vérifiées et accompagnement par l’équipe Wisal.',
  openGraph: { siteName: 'Wisal', locale: 'fr_MA', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#0b5fa5' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${figtree.variable} ${bricolage.variable}`}>
      <body className="min-h-dvh flex flex-col">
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
