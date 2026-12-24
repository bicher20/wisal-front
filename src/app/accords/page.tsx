import type { Metadata } from 'next';
import { LienAccords } from '@/components/consents/lien-accords';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('site.accords.titre', 'Mes accords de partage'), robots: { index: false, follow: false }, referrer: 'no-referrer' };
}

/** Lien reçu par e-mail après une demande sans compte : donner ou retirer un accord, partenaire par partenaire. */
export default async function Page() {
  const { t } = await dict();
  return (
    <div className="mx-auto max-w-[720px] px-4 py-10 sm:px-6">
      <h1 className="text-[1.875rem] font-bold leading-tight text-brand-ink">{t('site.accords.titre', 'Mes accords de partage')}</h1>
      <p className="mt-2 text-subtle">{t('site.accords.intro', 'Vous décidez, partenaire par partenaire, à qui Wisal peut transmettre votre demande.')}</p>
      <div className="mt-6 rounded-[var(--radius)] bg-card p-5 shadow-card sm:p-6">
        <LienAccords />
      </div>
    </div>
  );
}
