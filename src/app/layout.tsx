import { Suspense } from 'react';
import { dict } from '@/lib/content/dictionary';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Providers } from '@/components/providers';
import { StatsTracker } from '@/components/stats/stats-tracker';
import { WhatsAppButton } from '@/components/whatsapp/whatsapp-button';
import { getStatsConfig } from '@/lib/stats/config';
import { SiteInfoProvider } from '@/lib/site/context';
import { getSiteInfo } from '@/lib/site/info';
import { env } from '@/lib/env';
import { JsonLd, organizationLd, websiteLd } from '@/lib/seo/jsonld';
import { SITE } from '@/lib/seo/site';
import './globals.css';

// Polices auto-hébergées (aucun appel à Google Fonts) : Inter pour le texte (refonte du 20/12/2026), sous-ensemble latin
// (français complet, œ et ’ compris) ; les rares caractères hors latin passent par la police système.
const inter = localFont({
  src: [{ path: '../fonts/inter-latin-wght-normal.woff2', weight: '100 900' }],
  variable: '--font-inter',
  display: 'swap',
});
// Lexend : police du logo Wisal.ma, utilisée pour les titres
const lexend = localFont({
  src: [
    { path: '../fonts/lexend-latin-wght-normal.woff2', weight: '100 900' },
  ],
  variable: '--font-lexend',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: t('site.commun.meta_titre_site', 'Wisal.ma — L’écosystème dentaire au Maroc'), template: t('site.commun.meta_gabarit_titre', '{page} | Wisal.ma', { page: '%s' }) },
  description: t('site.commun.locaux_pour_cabinet_cession_financement', 'Locaux pour cabinet, cession, financement et équipement dentaire au Maroc : annonces vérifiées et accompagnement par l’équipe Wisal.'),
  applicationName: SITE.name,
  publisher: SITE.publisher.legalName,
  // rien-en-dur: nom de marque (identité constante de l’entité pour les moteurs)
  openGraph: { siteName: 'Wisal.ma', locale: 'fr_MA', type: 'website' },
  twitter: { card: 'summary_large_image' },
  alternates: { types: { 'application/rss+xml': [{ url: '/media/rss.xml', title: t('site.commun.actualites_wisal', 'Actualités Wisal') }] } },
};
}

export const viewport: Viewport = { themeColor: '#ffffff' };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [{ t: tf }, siteInfo, statsConfig] = await Promise.all([dict(), getSiteInfo(), getStatsConfig()]);
  return (
    <html lang="fr" className={`${inter.variable} ${lexend.variable}`}>
      <body className="min-h-dvh flex flex-col">
        {/* Entité Wisal.ma (éditeur ALL MEDICAL SARL AU) et site : reliées par @id aux données des autres pages */}
        <JsonLd data={[organizationLd(), websiteLd()]} />
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">
          {tf('site.commun.aller_au_contenu', 'Aller au contenu')}</a>
        <Providers>
          {/* Identité de l'éditeur, contact et WhatsApp (Paramètres › Société et contact) pour les écrans du navigateur */}
          <SiteInfoProvider value={siteInfo}>
            <SiteHeader />
            <main id="contenu" className="min-h-[calc(100dvh-4rem)] flex-1">
              {children}
            </main>
            <SiteFooter />
            {/* Adresse courante (usePathname) : rendu côté navigateur, hors du pré-rendu statique */}
            <Suspense fallback={null}>
              <WhatsAppButton />
            </Suspense>
          </SiteInfoProvider>
          {/* Mesure d'audience sans cookie : après le contenu (contexte des fiches posé avant la page vue) */}
          <Suspense fallback={null}>
            <StatsTracker config={statsConfig} />
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
