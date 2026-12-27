import { ExampleBadge } from '@/components/ui/example-badge';
import { dictRecord } from '@/lib/content/current';
import Image from 'next/image';
import Link from 'next/link';
import { getRelated } from '@/lib/tags/data';
import { previewHref, TARGET_TITLES, type PublicTarget } from '@/lib/tags/types';

// @dictionnaire option.titres_suggestions
const TITLES: Partial<Record<PublicTarget, string>> = dictRecord('option.titres_suggestions', { course: 'Formations liées', page: 'Articles liés', product: 'Produits utiles', listing: 'Offres liées', inspiration: 'Idées d’aménagement' });

/**
 * Suggestions croisées entre rubriques (tags communs) : un bloc par type demandé, masqué s'il est vide.
 * Rendu serveur, mis en cache ; aucun bloc vide affiché.
 */
export async function RelatedBlock({ target, id, want, limit = 3 }: { target: PublicTarget; id: string; want: PublicTarget[]; limit?: number }) {
  const groups = await getRelated(target, id, want, limit);
  const blocks = want.filter((w) => (groups[w]?.length ?? 0) > 0);
  if (!blocks.length) return null;
  return (
    <div className="flex flex-col gap-6">
      {blocks.map((w) => (
        <section key={w} aria-labelledby={`related-${w}`}>
          <h2 id={`related-${w}`} className="mb-3 text-lg font-bold text-brand-ink">
            {TITLES[w] ?? TARGET_TITLES[w]}
          </h2>
          <ul className="flex flex-col gap-2">
            {groups[w]!.map((p) => (
              <li key={p.id}>
                <Link href={previewHref(p)} className="flex min-h-11 items-center gap-3 rounded-[var(--radius)] shadow-card bg-card p-3 transition-colors hover:shadow-raised">
                  {p.image ? <Image src={p.image} alt="" width={56} height={42} className="h-[42px] w-14 shrink-0 rounded object-cover" /> : null}
                  <span className="min-w-0">
                    <span className="block font-medium leading-snug text-ink">{p.title}</span>
                    {p.subtitle ? <span className="mt-0.5 block truncate text-sm text-subtle">{p.subtitle}</span> : null}
                    <ExampleBadge show={p.isExample} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
