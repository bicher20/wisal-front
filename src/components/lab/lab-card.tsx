import { dict } from '@/lib/content/dictionary';
import { CheckCircle, Clock, Cube, MapPin } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import type { LabCard as Card, LabMeta } from '@/lib/lab/types';
import { ExampleBadge } from '@/components/ui/example-badge';
import { CardImage } from '@/components/ui/card-image';

/** Carte d'un laboratoire dans l'annuaire. */
/** `priority` : première carte visible (image LCP sur mobile, parcours-18) chargée en priorité, sans attente du lazy-loading. */
export async function LabCard({ lab, meta, priority = false }: { lab: Card; meta: LabMeta | null; priority?: boolean }) {
  const { t: tf } = await dict();
  const works = lab.workTypes.slice(0, 4).map((k) => meta?.workTypes[k]?.label ?? k);
  return (
    <article className="relative flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-4 shadow-card transition-colors hover:border-line-strong sm:flex-row">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[calc(var(--radius)-4px)] bg-page sm:w-44">
        {lab.photo ? (
          <CardImage src={lab.photo} alt="" fill sizes="(min-width: 640px) 176px, 100vw" className="object-cover" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} fallback={<div className="flex h-full items-center justify-center text-subtle-2"> <Cube size={36} aria-hidden /> </div>} />
        ) : (
          <div className="flex h-full items-center justify-center text-subtle-2">
            <Cube size={36} aria-hidden />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {lab.verified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">
              <CheckCircle size={14} weight="bold" aria-hidden />{' ' + tf('site.labo.verifie', 'Vérifié')}</span>
          ) : (
            <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-subtle">{tf('site.labo.en_cours_de_verification', 'En cours de vérification')}</span>
          )}
          {lab.acceptsDigital && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-ink">{tf('site.labo.empreintes_numeriques', 'Empreintes numériques')}</span>}
          <ExampleBadge show={lab.isExample} />
        </div>
        <h2 className="text-lg font-semibold leading-snug text-ink">
          <Link href={`/lab/${lab.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {lab.name}
          </Link>
        </h2>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-subtle">
          {lab.city && (
            <span className="inline-flex items-center gap-1">
              <MapPin size={16} aria-hidden /> {lab.city}
              {lab.citiesServed.length > 0 && <span className="text-subtle-2">{' ' + tf('site.labo.livre', '· livre') + ' '}{lab.citiesServed.slice(0, 3).join(', ')}{lab.citiesServed.length > 3 ? '…' : ''}</span>}
            </span>
          )}
          {lab.turnaroundDays && (
            <span className="inline-flex items-center gap-1">
              <Clock size={16} aria-hidden />{' ' + tf('site.labo.environ', 'environ') + ' '}{lab.turnaroundDays} j
            </span>
          )}
        </p>
        {works.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label={tf('site.labo.travaux_proposes', 'Travaux proposés')}>
            {works.map((w) => (
              <li key={w} className="rounded-lg bg-page px-2 py-1 text-xs text-ink">
                {w}
              </li>
            ))}
            {lab.workTypes.length > 4 && <li className="px-1 py-1 text-xs text-subtle">+{lab.workTypes.length - 4}</li>}
          </ul>
        )}
      </div>
    </article>
  );
}
