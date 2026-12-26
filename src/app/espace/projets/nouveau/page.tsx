import type { Metadata } from 'next';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { CreationProjet } from '@/components/cabinet/creation-projet';
import { dict } from '@/lib/content/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return { title: t('projet.meta.nouveau', 'Nouveau projet de cabinet') };
}

export default async function Page() {
  const { t } = await dict();
  return (
    <>
      <Link href="/espace/projets" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-subtle hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> {t('projet.retour', 'Mes projets')}
      </Link>
      <h1 className="mb-6 mt-1 text-[1.75rem] font-bold leading-tight text-brand-ink sm:text-[2.125rem]">{t('projet.meta.nouveau', 'Nouveau projet de cabinet')}</h1>
      <div className="max-w-3xl rounded-[var(--radius)] bg-card p-5 shadow-card sm:p-8">
        <CreationProjet />
      </div>
    </>
  );
}
