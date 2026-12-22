import type { Metadata } from 'next';
import Link from 'next/link';
import { dict } from '@/lib/content/dictionary';
import { env } from '@/lib/env';
import { getLegalPage, LEGAL_TITLES, legalPath, type LegalLocale, type LegalSlug } from '@/lib/legal/data';
import { arabicFont } from './arabic-font';

/**
 * Textes fixes des pages légales, modifiables dans l'admin (groupe « Fiches, panier et parcours du site ») : une clé par
 * langue de page (les clés « ar_ » portent le texte de la page arabe). Le nom de l'autre langue et son code restent fixes.
 */
const texts = (tf: (key: string, fallback: string) => string) =>
  ({
    fr: {
      pending: tf('site.legal.en_cours', 'Page en cours de validation'),
      pendingText: tf('site.legal.en_cours_texte', 'Ce texte est en cours de rédaction et de validation juridique. Il sera publié prochainement.'),
      updated: tf('site.legal.mise_a_jour', 'Dernière mise à jour'),
      version: tf('site.legal.version', 'Version'),
      // rien-en-dur: nom de la langue écrit dans cette langue (lien de changement de langue)
      other: 'العربية',
      otherLang: 'ar',
      home: tf('site.legal.retour_accueil', 'Retour à l’accueil'),
      contents: tf('site.legal.informations_legales', 'Informations légales'),
    },
    ar: {
      pending: tf('site.legal.ar_en_cours', 'الصفحة قيد المصادقة'),
      pendingText: tf('site.legal.ar_en_cours_texte', 'هذا النص قيد التحرير والمصادقة القانونية، وسيُنشر قريباً.'),
      updated: tf('site.legal.ar_mise_a_jour', 'آخر تحديث'),
      version: tf('site.legal.ar_version', 'الصيغة'),
      // rien-en-dur: nom de la langue écrit dans cette langue (lien de changement de langue)
      other: 'Français',
      otherLang: 'fr',
      home: tf('site.legal.ar_retour_accueil', 'العودة إلى الصفحة الرئيسية'),
      contents: tf('site.legal.ar_informations_legales', 'المعلومات القانونية'),
    },
  }) as const;

/** Mise en forme du HTML nettoyé par l'API (titres, listes, tableaux défilants sur mobile, encadré « projet préliminaire »). */
const PROSE = [
  'text-base leading-[1.75] text-ink',
  '[&_h2]:mb-3 [&_h2]:mt-9 [&_h2]:text-[1.35rem] [&_h2]:font-bold [&_h2]:leading-snug [&_h2]:text-ink',
  '[&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-[1.1rem] [&_h3]:font-semibold [&_h3]:text-ink',
  '[&_p]:my-3',
  '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:ps-[1.4rem] [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:ps-[1.4rem] [&_li]:my-1.5',
  '[&_a]:text-[var(--link)] [&_a]:underline',
  // Numéro de téléphone lisible de gauche à droite, y compris dans la page arabe
  '[&_a[href^=tel]]:[direction:ltr] [&_a[href^=tel]]:[unicode-bidi:isolate]',
  '[&_blockquote]:mb-6 [&_blockquote]:rounded-xl [&_blockquote]:border-s-4 [&_blockquote]:border-brand [&_blockquote]:bg-brand-soft [&_blockquote]:px-[1.1rem] [&_blockquote]:py-[0.9rem] [&_blockquote]:text-[0.95rem]',
  '[&_table]:my-4 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-[0.95rem]',
  '[&_th]:border [&_th]:border-line [&_th]:bg-[var(--surface-tertiary)] [&_th]:px-3 [&_th]:py-2.5 [&_th]:text-start [&_th]:align-top [&_th]:font-semibold',
  '[&_td]:border [&_td]:border-line [&_td]:px-3 [&_td]:py-2.5 [&_td]:text-start [&_td]:align-top',
].join(' ');

const date = (d: string, locale: LegalLocale) =>
  new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA' : 'fr-MA', { dateStyle: 'long', timeZone: 'Africa/Casablanca', numberingSystem: 'latn' }).format(new Date(d));

/** Métadonnées : non indexée tant qu'elle n'est pas publiée ; versions linguistiques déclarées une fois publiées. */
export async function legalMetadata(slug: LegalSlug, locale: LegalLocale): Promise<Metadata> {
  const page = await getLegalPage(slug, locale);
  const title = page?.seo.title || page?.title || LEGAL_TITLES[slug][locale];
  if (!page) return { title, robots: { index: false, follow: true }, alternates: { canonical: legalPath(slug, locale) } };
  const languages: Record<string, string> = {};
  for (const l of page.availableLocales) if (l === 'fr' || l === 'ar') languages[l === 'ar' ? 'ar-MA' : 'fr-MA'] = `${env.NEXT_PUBLIC_SITE_URL}${legalPath(slug, l)}`;
  return {
    title,
    description: page.seo.description || page.excerpt || undefined,
    robots: page.seo.noindex ? { index: false, follow: true } : undefined,
    alternates: { canonical: legalPath(slug, locale), languages },
  };
}

/** Page d'un texte légal, en français ou en arabe (sens de lecture de droite à gauche). */
export async function LegalPageView({ slug, locale }: { slug: LegalSlug; locale: LegalLocale }) {
  const page = await getLegalPage(slug, locale);
  const { t: tf } = await dict();
  const t = texts(tf)[locale];
  const other = t.otherLang as LegalLocale;
  const rtl = locale === 'ar';
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} lang={rtl ? 'ar' : 'fr'} className={rtl ? `${arabicFont.className} ${arabicFont.variable}` : arabicFont.variable}>
      <div className="mx-auto max-w-[820px] px-4 py-8 sm:px-6 lg:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-subtle-2">{t.contents}</p>
          <Link href={legalPath(slug, other)} hrefLang={other} lang={other} className="rounded-full border border-line bg-card px-3 py-1.5 font-sans text-sm font-semibold text-ink hover:bg-page" style={other === 'ar' ? { fontFamily: 'var(--font-arabic), var(--font-sans)' } : { fontFamily: 'var(--font-sans)' }}>
            {t.other}
          </Link>
        </div>
        {page ? (
          <article>
            <h1 className="text-3xl font-bold leading-tight text-brand-ink sm:text-4xl" style={rtl ? { fontFamily: 'var(--font-arabic)', letterSpacing: 0 } : undefined}>
              {page.title}
            </h1>
            <p className="mt-3 text-sm text-subtle">
              {t.updated} : {date(page.updatedAt, locale)} · {t.version} {page.version}
            </p>
            <div className="mt-8 rounded-[var(--radius)] shadow-card bg-card p-5 sm:p-8">
              {page.blocks.map((b, i) =>
                b.type === 'rich_text' && typeof b.html === 'string' ? (
                  // HTML nettoyé par l'API à l'enregistrement (liste blanche de balises, sans script ni style)
                  // data-e2e-ignore-hydration : liens du texte (tel:, mailto:) en HTML simple, jamais hydratés par React
                  <div key={i} className={PROSE} data-e2e-ignore-hydration dangerouslySetInnerHTML={{ __html: b.html }} />
                ) : null,
              )}
            </div>
          </article>
        ) : (
          <div className="rounded-[var(--radius)] border border-dashed border-line-strong bg-card p-10 text-center" role="status">
            <h1 className="text-2xl font-bold text-brand-ink" style={rtl ? { fontFamily: 'var(--font-arabic)', letterSpacing: 0 } : undefined}>
              {LEGAL_TITLES[slug][locale]}
            </h1>
            <p className="mt-3 font-semibold text-ink">{t.pending}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-subtle">{t.pendingText}</p>
            <Link href="/" className="mt-6 inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white">
              {t.home}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
