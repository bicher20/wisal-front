import Link from 'next/link';
import type { ReactNode } from 'react';
import { dict } from '@/lib/content/dictionary';
import type { DictItem } from '@/lib/content/shared';
import { getSiteInfo } from '@/lib/site/info';

/**
 * Éditeur, tel qu'il figure dans les mentions légales (Paramètres › Société et contact), puis ce que seule l'équipe peut dire : le lien
 * entre l'éditeur et Wisal, l'équipe, les partenaires, les chiffres et les témoignages. Ces parties viennent du dictionnaire (Libellés et
 * listes › Textes des pages de rubrique › « Qui sommes-nous »). Vides au départ, elles ne s'affichent pas : rien n'est inventé.
 */
export async function Editeur() {
  const [{ t, free }, info] = await Promise.all([dict(), getSiteInfo()]);
  const lien = t('apropos.lien_editeur', '');
  const [equipe, partenaires, chiffres, temoignages] = [free('apropos.equipe', []), free('apropos.partenaires', []), free('apropos.chiffres', []), free('apropos.temoignages', [])];
  const c = info?.company;
  return (
    <>
      {info && c && (
        <Partie id="editeur" titre={t('apropos.editeur_titre', 'Qui édite Wisal')}>
          {lien && <p className="mb-5 max-w-3xl text-[1.0625rem] leading-relaxed text-ink">{lien}</p>}
          <dl className="grid gap-x-10 gap-y-4 rounded-[1.75rem] bg-page p-6 sm:grid-cols-2 sm:p-8">
            <Ligne nom={t('apropos.societe', 'Société')}>{c.name}, {c.legalForm.fr}</Ligne>
            <Ligne nom={t('apropos.directeur', 'Directeur de la publication')}>{c.publicationDirector.fr}</Ligne>
            <Ligne nom={t('apropos.siege', 'Siège')}>{c.address.fr}</Ligne>
            <Ligne nom={t('apropos.registre', 'Registre du commerce')}>{t('apropos.registre_valeur', '{ville}, n° {numero}', { ville: c.rcCity.fr, numero: c.rcNumber })}</Ligne>
            <Ligne nom={t('apropos.contact', 'Contact')}>
              <a href={info.contact.phoneHref} dir="ltr" className="inline-flex min-h-6 items-center font-semibold text-brand-ink underline underline-offset-2">{info.contact.phone}</a>
              <br />
              <a href={`mailto:${info.contact.email}`} className="inline-flex min-h-6 items-center font-semibold text-brand-ink underline underline-offset-2">{info.contact.email}</a>
            </Ligne>
            <Ligne nom={t('apropos.horaires', 'Horaires de l’équipe')}>{info.contact.hours.fr}</Ligne>
          </dl>
          <Link href="/mentions-legales" className="mt-3 inline-flex min-h-11 items-center font-semibold text-brand-ink underline underline-offset-4">{t('apropos.mentions', 'Lire les mentions légales')}</Link>
        </Partie>
      )}
      {equipe.length > 0 && (
        <Partie id="equipe" titre={t('apropos.equipe_titre', 'L’équipe')}>
          <Cartes items={equipe} />
        </Partie>
      )}
      {chiffres.length > 0 && (
        <Partie id="chiffres" titre={t('apropos.chiffres_titre', 'Wisal en chiffres')}>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {chiffres.map((x) => (
              <div key={x.value} className="flex flex-col-reverse justify-end gap-1 rounded-[var(--radius)] bg-card p-6 shadow-card">
                <dt className="text-[0.9375rem] text-subtle">{x.description}</dt>
                <dd className="font-display text-[2rem] font-bold leading-none text-brand-ink">{x.label}</dd>
              </div>
            ))}
          </dl>
        </Partie>
      )}
      {partenaires.length > 0 && (
        <Partie id="partenaires" titre={t('apropos.partenaires_titre', 'Nos partenaires')}>
          <Cartes items={partenaires} />
        </Partie>
      )}
      {temoignages.length > 0 && (
        <Partie id="temoignages" titre={t('apropos.temoignages_titre', 'Ils utilisent Wisal')}>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {temoignages.map((x) => (
              <li key={x.value} className="rounded-[var(--radius)] bg-card p-6 shadow-card">
                {x.description && <blockquote className="text-[1.0625rem] leading-relaxed text-ink">« {x.description} »</blockquote>}
                <p className="mt-4 font-semibold text-brand-ink">{x.label}</p>
              </li>
            ))}
          </ul>
        </Partie>
      )}
    </>
  );
}

function Partie({ id, titre, children }: { id: string; titre: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12">
      <h2 id={id} className="mb-5 text-2xl font-semibold text-brand-ink sm:text-[1.75rem]">{titre}</h2>
      {children}
    </section>
  );
}

const Ligne = ({ nom, children }: { nom: string; children: ReactNode }) => (
  <div>
    <dt className="text-sm text-subtle">{nom}</dt>
    <dd className="mt-0.5 text-ink">{children}</dd>
  </div>
);

const Cartes = ({ items }: { items: DictItem[] }) => (
  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {items.map((x) => (
      <li key={x.value} className="rounded-[var(--radius)] bg-card p-6 shadow-card">
        <p className="font-display text-lg font-semibold text-brand-ink">{x.label}</p>
        {x.description && <p className="mt-1 text-[0.9375rem] text-subtle">{x.description}</p>}
      </li>
    ))}
  </ul>
);
