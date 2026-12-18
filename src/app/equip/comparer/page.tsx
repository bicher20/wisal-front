import type { Metadata } from 'next';
import Link from 'next/link';
import { CompareView } from '@/components/equip/compare-view';

export const metadata: Metadata = {
  title: 'Comparer du matériel dentaire',
  description: 'Comparez jusqu’à 4 équipements dentaires d’une même catégorie et demandez un devis groupé.',
  robots: { index: false, follow: true },
};

export default function ComparePage() {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <Link href="/equip" className="hover:text-ink">Équipement</Link> <span aria-hidden>/</span> <span className="text-subtle">Comparer</span>
      </nav>
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">Comparer</h1>
      <CompareView />
    </div>
  );
}
