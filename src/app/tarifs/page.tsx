import { CheckCircle } from '@phosphor-icons/react/dist/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Breadcrumb } from '@/components/breadcrumb';
import { phraseCv, phraseOfferts } from '@/components/tarifs/cout-cvtheque';
import { Unavailable } from '@/components/unavailable';
import { PaymentHelp } from '@/components/whatsapp/payment-help';
import { dict } from '@/lib/content/dictionary';
import { formatNumber } from '@/lib/format';
import { PRICING_PATH, PUBLISH_PATH } from '@/lib/rubrics';
import { pageMetadata } from '@/lib/seo/metadata';
import { getPricing } from '@/lib/site/pricing';

/** Navigation instantanée vérifiée par Next en développement. */
export const instant = true;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await dict();
  return pageMetadata({ title: t('tarifs.titre', 'Tarifs et fonctionnement'), description: t('tarifs.seo_description', 'Ce qui est gratuit sur Wisal, ce qui est payant, le prix des packs de crédits et des mises en avant, et comment régler.'), path: PRICING_PATH });
}

// @dictionnaire tarifs.gratuit
const GRATUIT = [
  { value: 'compte', label: 'Créer un compte', description: 'Pour tous les profils, sans abonnement.' },
  { value: 'projet', label: 'Suivre un projet de cabinet', description: 'Vos étapes, vos demandes et vos documents au même endroit.' },
  { value: 'annonces', label: 'Publier', description: 'Local, cabinet à céder, matériel d’occasion, offre d’emploi ou formation.' },
  { value: 'demandes', label: 'Envoyer une demande', description: 'Contact d’annonce, financement, devis : sans engagement.' },
  { value: 'candidature', label: 'Postuler', description: 'Votre profil, votre CV et le suivi de vos candidatures.' },
  { value: 'simulation', label: 'Simuler et estimer', description: 'Crédit ou valeur d’un cabinet, à titre indicatif.' },
];

// @dictionnaire tarifs.autres
const AUTRES = [
  { value: 'fournitures', label: 'Fournitures', description: 'Le prix de chaque produit et les frais de livraison s’affichent avant la commande.' },
  { value: 'formations', label: 'Formations', description: 'Chaque organisme fixe son tarif, affiché sur la formation. Certaines sont gratuites.' },
  { value: 'accompagnement', label: 'Publicité et accompagnement d’une cession', description: 'Sur devis, avec un contrat à part.' },
];

/**
 * « Tarifs et fonctionnement » : montants, crédits offerts et moyen de paiement viennent des réglages de l'API ; les phrases, du
 * dictionnaire. Remboursement : résumé des conditions de vente, qui seules engagent.
 */
export default async function TarifsPage() {
  const [{ t, free, list }, pricing] = await Promise.all([dict(), getPricing()]);
  const prix = (mad: number) => (mad > 0 ? t('tarifs.prix_ttc', '{prix} MAD TTC', { prix: formatNumber(mad) }) : t('tarifs.sur_demande', 'Prix sur demande'));
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-8 pt-6 sm:px-6 lg:px-8">
      <Breadcrumb items={[{ t: ['tarifs.ariane', 'Tarifs'] }]} />
      <header className="mt-6 max-w-3xl">
        <h1 className="text-[2rem] font-bold leading-tight text-brand-ink sm:text-[2.75rem]">{t('tarifs.titre', 'Tarifs et fonctionnement')}</h1>
        <p className="mt-3 text-lg leading-relaxed text-subtle">{t('tarifs.intro', 'Chercher, publier, postuler et envoyer une demande : c’est gratuit. Voici ce qui est payant, à quel prix, et comment régler.')}</p>
      </header>

      <Section id="gratuit" titre={t('tarifs.gratuit_titre', 'Ce qui est gratuit')}>
        <ul className="grid gap-x-8 gap-y-5 rounded-[1.75rem] bg-brand-soft p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-3">
          {free('tarifs.gratuit', GRATUIT).map((g) => (
            <li key={g.value} className="flex gap-3">
              <CheckCircle size={22} weight="fill" className="mt-0.5 shrink-0 text-brand" aria-hidden />
              <div>
                <p className="font-semibold text-brand-ink">{g.label}</p>
                {g.description && <p className="mt-0.5 text-[0.9375rem] text-ink">{g.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {!pricing ? (
        <div className="mt-12"><Unavailable /></div>
      ) : (
        <>
          <Section id="credits" titre={t('tarifs.credits_titre', 'Recruteurs : ouvrir un CV de la CVthèque')} texte={[t('tarifs.credits_texte', 'Les profils sont anonymes. Ouvrir un CV montre le nom, les coordonnées et le parcours, sans limite de durée.'), phraseCv(t, pricing.credits.perCv), pricing.credits.perCv > 0 ? t('tarifs.une_fois', 'Un même CV n’est compté qu’une fois.') : null, phraseOfferts(t, pricing.credits.welcome)]}>
            {pricing.credits.perCv > 0 && pricing.credits.packs.length > 0 && (
              <>
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {pricing.credits.packs.map((p) => (
                    <Offre key={p.key} nom={t('tarifs.pack', 'Pack {nom}', { nom: p.label })} contenu={p.credits > 1 ? t('tarifs.credits_n', '{n} crédits', { n: formatNumber(p.credits) }) : t('tarifs.credits_1', '1 crédit')} prix={prix(p.priceMad)} />
                  ))}
                </ul>
                <Link href="/espace/credits" className="mt-5 inline-flex h-12 items-center rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-hover">{t('tarifs.choisir_pack', 'Choisir un pack')}</Link>
              </>
            )}
          </Section>

          {pricing.featured.length > 0 && (
            <Section id="mise-en-avant" titre={t('tarifs.une_titre', 'Annonceurs : passer « À la une »')} texte={[t('tarifs.une_texte', 'Publier reste gratuit. Cette option facultative affiche votre annonce dans l’encart « À la une », au-dessus des résultats, avec la mention « Sponsorisé ».')]}>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pricing.featured.map((o) => (
                  <Offre key={o.key} nom={o.label} contenu={o.days > 1 ? t('tarifs.jours_n', '{n} jours d’affichage', { n: o.days }) : t('tarifs.jours_1', '1 jour d’affichage')} prix={prix(o.priceMad)} />
                ))}
              </ul>
            </Section>
          )}
        </>
      )}

      <Section id="autres" titre={t('tarifs.autres_titre', 'Les autres services payants')}>
        <dl className="divide-y divide-line border-y border-line">
          {list('tarifs.autres', AUTRES).map((a) => (
            <div key={a.value} className="grid gap-1 py-4 sm:grid-cols-[18rem_minmax(0,1fr)] sm:gap-6">
              <dt className="font-semibold text-brand-ink">{a.label}</dt>
              <dd className="text-subtle">{a.description}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="regler">
          <h2 id="regler" className="text-2xl font-semibold text-brand-ink">{t('tarifs.regler_titre', 'Comment régler')}</h2>
          {pricing && (
            <p className="mt-2 text-subtle">
              {pricing.cardPayment
                ? t('tarifs.regler_carte', 'Par carte bancaire, sur la page sécurisée du CMI, ou par virement avec l’équipe Wisal.')
                : t('tarifs.regler_virement', 'Crédits et mises en avant se règlent par virement, avec l’équipe Wisal. Le paiement par carte n’est pas ouvert pour le moment.')}
            </p>
          )}
          <PaymentHelp className="mt-4" />
        </section>
        <section aria-labelledby="rembourser">
          <h2 id="rembourser" className="text-2xl font-semibold text-brand-ink">{t('tarifs.rembourser_titre', 'Remboursement')}</h2>
          <p className="mt-2 text-subtle">{t('tarifs.rembourser_texte', 'Les crédits achetés et non utilisés sont remboursables pendant 14 jours après l’achat, sur simple demande. Les règles des fournitures, des formations et des mises en avant sont dans les conditions de vente.')}</p>
          <Link href="/cgv" className="mt-3 inline-flex min-h-11 items-center font-semibold text-brand-ink underline underline-offset-4">{t('tarifs.lire_cgv', 'Lire les conditions de vente')}</Link>
        </section>
      </div>

      <div className="mt-14 flex flex-wrap items-center gap-3 border-t border-line pt-8">
        <Link href={PUBLISH_PATH} className="inline-flex h-12 items-center rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-hover">{t('tarifs.publier', 'Publier une annonce')}</Link>
        <Link href="/mon-projet" className="inline-flex h-12 items-center rounded-full border-[1.5px] border-line-strong bg-card px-6 font-semibold text-brand-ink hover:border-brand">{t('tarifs.projet', 'Commencer mon projet')}</Link>
      </div>
    </div>
  );
}

/** « À la une » : guillemets jamais seuls en début ou en fin de ligne. */
const insecable = (s: string) => s.replace(/« /g, '«\u00a0').replace(/ ([»:?!;])/g, '\u00a0$1');

function Section({ id, titre, texte = [], children }: { id: string; titre: string; texte?: (string | null)[]; children?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12">
      <h2 id={id} className="text-2xl font-semibold text-brand-ink sm:text-[1.75rem]">{insecable(titre)}</h2>
      {texte.some(Boolean) && <p className="mt-2 max-w-3xl text-subtle">{insecable(texte.filter(Boolean).join(' '))}</p>}
      {children && <div className="mt-5">{children}</div>}
    </section>
  );
}

function Offre({ nom, contenu, prix }: { nom: string; contenu: string; prix: string }) {
  return (
    <li className="flex flex-col gap-1 rounded-[var(--radius)] bg-card p-6 shadow-card">
      <p className="font-semibold text-brand-ink">{nom}</p>
      <p className="font-display text-2xl font-bold text-brand-ink">{prix}</p>
      <p className="text-[0.9375rem] text-subtle">{contenu}</p>
    </li>
  );
}
