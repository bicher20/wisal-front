import type { Metadata } from 'next';
import Link from 'next/link';
import { ValuationForm } from '@/components/transfer/valuation-form';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export const metadata: Metadata = {
  title: 'Estimer la valeur d’un cabinet dentaire',
  description: 'Estimation indicative et gratuite de la valeur d’un cabinet dentaire au Maroc, à partir du chiffre d’affaires, du nombre de fauteuils et de l’ancienneté.',
  alternates: { canonical: '/transfer/estimation' },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:px-8">
      <nav aria-label="Fil d’Ariane" className="mb-4 text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span>{' '}
        <Link href="/transfer" className="hover:text-ink">Cession de cabinets</Link> <span aria-hidden>/</span> <span className="text-subtle">Estimation</span>
      </nav>
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">Estimer la valeur d’un cabinet</h1>
      <p className="mb-6 mt-1 max-w-2xl text-subtle">Une première fourchette en une minute, sans inscription. Pour une évaluation précise, l’équipe Wisal vous met en relation avec un expert.</p>
      <ValuationForm />
    </div>
  );
}
