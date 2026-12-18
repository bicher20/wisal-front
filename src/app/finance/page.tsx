import { Buildings, Handshake, Hammer, Tooth, Wallet } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import type { FAQPage, WithContext } from 'schema-dts';
import { CapacityCalculator } from '@/components/finance/capacity';
import { FrLocale } from '@/components/finance/locale';
import { Simulator } from '@/components/finance/simulator';
import { getFinanceMeta } from '@/lib/finance/data';
import { FALLBACK_META } from '@/lib/finance/types';
import { rubricMetadata } from '@/lib/seo/rubric';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

/** Valeurs par défaut ; la rédaction peut les remplacer dans l’admin (SEO des rubriques). */
const BASE_METADATA: Metadata = {
  title: 'Financement pour dentistes : crédit et leasing',
  description: 'Simulez votre crédit ou votre leasing pour un local, la reprise d’un cabinet ou de l’équipement dentaire, calculez votre capacité d’emprunt et faites étudier votre dossier gratuitement par Wisal.',
  alternates: { canonical: '/finance' },
};

export function generateMetadata() {
  return rubricMetadata('finance', BASE_METADATA);
}

const OBJECT_ICONS = { premises: Buildings, transfer: Handshake, equipment: Tooth, works: Hammer, cash: Wallet } as const;

const STEPS = [
  { t: 'Simulez', d: 'Estimez votre mensualité et votre capacité d’emprunt en quelques secondes.' },
  { t: 'Déposez votre dossier', d: 'Décrivez votre projet et ajoutez vos pièces en ligne, en toute confidentialité.' },
  { t: 'Un conseiller vous rappelle', d: 'Sous 2 heures ouvrées, il vérifie le dossier et le présente aux partenaires financiers adaptés.' },
];

const FAQ = [
  { q: 'La simulation vaut-elle offre de crédit ?', a: 'Non. Les résultats sont indicatifs et calculés à partir d’une fourchette de taux. Le taux, la durée et l’accord dépendent de l’étude de votre dossier par le partenaire financier.' },
  { q: 'Crédit ou leasing : que choisir ?', a: 'Le crédit convient au local, à la reprise d’un cabinet et aux travaux : vous êtes propriétaire tout de suite. Le leasing convient à l’équipement : vous louez le matériel et pouvez le racheter en fin de contrat pour la valeur résiduelle.' },
  { q: 'Le service est-il payant ?', a: 'L’étude de votre demande par Wisal est gratuite et sans engagement.' },
  { q: 'Quelles pièces préparer ?', a: 'En général : pièce d’identité, diplôme et inscription à l’Ordre, justificatifs de revenus, relevés bancaires et devis de l’objet à financer. La liste exacte s’affiche selon votre situation au moment du dépôt.' },
];

export default function FinancePage() {
  const faqLd: WithContext<FAQPage> = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, '\\u003c') }} />
      <nav aria-label="Fil d’Ariane" className="text-sm text-subtle-2">
        <Link href="/" className="hover:text-ink">Accueil</Link> <span aria-hidden>/</span> <span className="text-subtle">Finance</span>
      </nav>

      <header className="mt-4 max-w-3xl">
        <p className="inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">Wisal Finance</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight text-ink sm:text-4xl">Financez votre cabinet dentaire</h1>
        <p className="mt-3 text-lg text-subtle">Crédit ou leasing pour un local, une reprise, de l’équipement ou des travaux : simulez, déposez votre dossier, un conseiller Wisal le présente aux partenaires adaptés.</p>
      </header>

      <Suspense fallback={<CalculatorsSkeleton />}>
        <Calculators />
      </Suspense>

      <section aria-labelledby="objets" className="mt-12">
        <h2 id="objets" className="text-2xl font-bold text-ink">Ce que nous finançons</h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Object.entries(FALLBACK_META.objects).map(([k, label]) => {
            const Icon = OBJECT_ICONS[k as keyof typeof OBJECT_ICONS] ?? Wallet;
            return (
              <li key={k}>
                <Link href={`/finance/demande?objet=${k}`} className="flex h-full flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-4 transition-colors hover:border-line-strong">
                  <Icon size={28} className="text-brand" aria-hidden />
                  <span className="font-semibold text-ink">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="etapes" className="mt-12">
        <h2 id="etapes" className="text-2xl font-bold text-ink">Comment ça marche</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="rounded-[var(--radius)] border border-line bg-card p-5">
              <span className="flex size-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white" aria-hidden>{i + 1}</span>
              <p className="mt-3 font-semibold text-ink">{s.t}</p>
              <p className="mt-1 text-sm text-subtle">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq" className="mt-12">
        <h2 id="faq" className="text-2xl font-bold text-ink">Questions fréquentes</h2>
        <div className="mt-5 divide-y divide-line rounded-[var(--radius)] border border-line bg-card">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="cursor-pointer list-none font-semibold text-ink marker:hidden">
                <span className="flex items-center justify-between gap-3">
                  {f.q}
                  <span aria-hidden className="text-subtle transition-transform group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-2 text-sm text-subtle">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <p className="mt-10 rounded-[var(--radius)] border border-line bg-card p-4 text-xs text-subtle">
        <strong className="text-ink">Mention importante :</strong> {FALLBACK_META.disclaimer} Wisal met en relation avec des établissements de crédit et de leasing et n’octroie pas de crédit. Un crédit vous engage et doit être remboursé : vérifiez vos capacités de remboursement avant de vous engager.
      </p>
    </div>
  );
}

/** Simulateurs : dépendent des taux indicatifs réglés par l'équipe Wisal (lus depuis l'API, mis en cache 1 h). */
async function Calculators() {
  const meta = await getFinanceMeta();
  return (
    <FrLocale>
      <div className="mt-8">
        <Simulator meta={meta} />
      </div>
      <div className="mt-8">
        <CapacityCalculator meta={meta} />
      </div>
    </FrLocale>
  );
}

function CalculatorsSkeleton() {
  return (
    <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]" aria-busy>
      <div className="h-[560px] animate-pulse rounded-[var(--radius)] bg-card" />
      <div className="h-[320px] animate-pulse rounded-[var(--radius)] bg-card" />
    </div>
  );
}
