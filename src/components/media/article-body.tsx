import { dict } from '@/lib/content/dictionary';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import Link from 'next/link';
import type { Block } from '@/lib/media/types';

/*
 * Typographie de lecture longue : colonne ~68 caractères, interlignage confortable.
 * Le HTML vient du CMS et a été nettoyé par l'API à l'enregistrement (liste blanche de balises, aucun script).
 */
const prose =
  'text-[1.0625rem] leading-[1.75] text-ink/90 [&_a]:font-medium [&_a]:text-brand-ink [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:my-6 [&_blockquote]:border-l-4 [&_blockquote]:border-brand [&_blockquote]:pl-4 [&_blockquote]:italic [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:leading-tight [&_h2]:text-ink [&_h3]:mb-2 [&_h3]:mt-8 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-ink [&_li]:mb-1.5 [&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-5 [&_strong]:font-semibold [&_strong]:text-ink [&_table]:my-6 [&_table]:w-full [&_table]:text-sm [&_td]:border [&_td]:border-line [&_td]:p-2 [&_th]:border [&_th]:border-line [&_th]:bg-page [&_th]:p-2 [&_th]:text-left [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:pl-6';

const isInternal = (href: string) => href.startsWith('/');

function Cta({ href, label }: { href: string; label: string }) {
  const cls = 'inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-ink';
  return isInternal(href) ? (
    <Link href={href} className={cls}>
      {label} <ArrowRight size={16} aria-hidden />
    </Link>
  ) : (
    <a href={href} className={cls} rel="noopener noreferrer">
      {label} <ArrowRight size={16} aria-hidden />
    </a>
  );
}

export async function ArticleBody({ blocks }: { blocks: Block[] }) {
  const { t: tf } = await dict();
  return (
    <div className="max-w-[68ch]">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'rich_text':
            return <div key={i} className={prose} dangerouslySetInnerHTML={{ __html: (b as { html: string }).html }} />;
          case 'hero': {
            const h = b as { title: string; subtitle?: string };
            return (
              <p key={i} className="mb-6 text-xl font-semibold text-ink">
                {h.title}
                {h.subtitle ? <span className="mt-1 block text-base font-normal text-subtle">{h.subtitle}</span> : null}
              </p>
            );
          }
          case 'faq': {
            const f = b as { title?: string; items: { question: string; answer: string }[] };
            return (
              <section key={i} className="my-10" aria-labelledby={`faq-${i}`}>
                <h2 id={`faq-${i}`} className="mb-4 font-display text-2xl font-bold text-ink">
                  {f.title ?? tf('site.actualites.questions_frequentes', 'Questions fréquentes')}
                </h2>
                <div className="divide-y divide-line rounded-[var(--radius)] border border-line bg-card">
                  {f.items.map((q, j) => (
                    <details key={j} className="group px-4 py-3 [&_summary::-webkit-details-marker]:hidden">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-ink">
                        {q.question}
                        <span aria-hidden className="text-xl text-brand transition-transform group-open:rotate-45">
                          +
                        </span>
                      </summary>
                      <div className={`mt-2 ${prose} [&_p]:mb-2`} dangerouslySetInnerHTML={{ __html: q.answer }} />
                    </details>
                  ))}
                </div>
              </section>
            );
          }
          case 'cards': {
            const c = b as { title?: string; items: { title: string; text?: string; href?: string }[] };
            return (
              <section key={i} className="my-10">
                {c.title && <h2 className="mb-4 font-display text-2xl font-bold text-ink">{c.title}</h2>}
                <ul className="grid gap-3 sm:grid-cols-2">
                  {c.items.map((it, j) => (
                    <li key={j} className="relative rounded-[var(--radius)] border border-line bg-card p-4 transition-colors hover:border-brand">
                      <p className="font-semibold text-ink">
                        {it.href ? (
                          <Link href={it.href} className="after:absolute after:inset-0 after:content-['']">
                            {it.title}
                          </Link>
                        ) : (
                          it.title
                        )}
                      </p>
                      {it.text && <p className="mt-1 text-sm text-subtle">{it.text}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            );
          }
          case 'cta': {
            const c = b as { title: string; text?: string; ctaLabel: string; ctaHref: string };
            return (
              <aside key={i} className="my-10 flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-brand-soft p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-lg font-bold text-ink">{c.title}</p>
                  {c.text && <p className="text-sm text-subtle">{c.text}</p>}
                </div>
                <Cta href={c.ctaHref} label={c.ctaLabel} />
              </aside>
            );
          }
          case 'image': {
            const im = b as { imageUrl?: { large: string } | null; alt: string; caption?: string };
            if (!im.imageUrl) return null;
            return (
              <figure key={i} className="my-8">
                <Image src={im.imageUrl.large} alt={im.alt} width={1600} height={900} sizes="(min-width: 768px) 68ch, 100vw" className="h-auto w-full rounded-[var(--radius)] bg-page" />
                {im.caption && <figcaption className="mt-2 text-sm text-subtle">{im.caption}</figcaption>}
              </figure>
            );
          }
          default:
            return null;
        }
      })}
    </div>
  );
}
