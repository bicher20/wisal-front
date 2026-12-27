'use client';

import { ArrowRight, LockSimple } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { RubricIcon } from '@/components/ui/rubric-icon';
import { msg, type Msg } from '@/lib/content/shared';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useMe } from '@/lib/session';
import { useUsages, type Usages } from '@/lib/usages';

type Choix = { rubric: string; href: string; titre: Msg; texte: Msg; /** Droit exigé par l'API ; absent : ouvert à tous. */ droit?: keyof Usages['canPublish']; reserve?: Msg };

/** Types d'annonce réellement pris en charge, chacun avec son formulaire. Celui-ci demande la connexion s'il le faut, puis y revient. */
export const CHOIX: Choix[] = [
  { rubric: 'immo', href: '/immo/publier', droit: 'listing', titre: msg('publier.local', 'Un local ou un cabinet à louer ou à vendre'), texte: msg('publier.local_texte', 'Photos, surface, ville et prix.'), reserve: msg('publier.local_reserve', 'Réservé aux chirurgiens-dentistes, propriétaires et agences.') },
  { rubric: 'transfer', href: '/transfer/ceder', titre: msg('publier.cession', 'Un cabinet à céder'), texte: msg('publier.cession_texte', 'En toute confidentialité : ni votre nom ni votre adresse ne sont publiés.') },
  { rubric: 'equip', href: '/espace/reventes/nouvelle', droit: 'resale', titre: msg('publier.materiel', 'Du matériel d’occasion'), texte: msg('publier.materiel_texte', 'État, prix et photos de votre équipement.'), reserve: msg('publier.materiel_reserve', 'Réservé aux chirurgiens-dentistes.') },
  { rubric: 'career', href: '/espace/career/offres/nouvelle', droit: 'job', titre: msg('publier.emploi', 'Une offre d’emploi ou de stage'), texte: msg('publier.emploi_texte', 'CDI, CDD, remplacement, stage : recevez les candidatures dans votre espace.'), reserve: msg('publier.emploi_reserve', 'Réservé aux structures qui recrutent : cabinets, laboratoires, fournisseurs, organismes de formation.') },
  { rubric: 'academy', href: '/espace/academy/organisateur/nouvelle', droit: 'course', titre: msg('publier.formation', 'Une formation'), texte: msg('publier.formation_texte', 'Programme, dates, places et tarif.'), reserve: msg('publier.formation_reserve', 'Réservé aux organismes de formation.') },
];

export function ChoixAnnonce() {
  const { t: tf, tm } = useDictionary();
  const { data: me } = useMe();
  const { data: usages } = useUsages(!!me);
  return (
    <ul className="mt-8 grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
      {CHOIX.map((c) => {
        // Droits inconnus (visiteur, lecture en cours, API en panne) : le choix reste ouvert, le formulaire et l'API décident
        const ferme = !!me && !!usages && !!c.droit && !usages.canPublish[c.droit];
        return (
          <li key={c.href} className={`relative flex items-start gap-4 rounded-[1.75rem] p-5 sm:p-6 ${ferme ? 'bg-page' : 'bg-card shadow-card transition-shadow hover:shadow-raised'}`}>
            <RubricIcon rubric={c.rubric} />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-semibold leading-snug text-brand-ink">
                {ferme ? tm(c.titre) : <Link href={c.href} className="after:absolute after:inset-0 after:rounded-[inherit] after:content-['']">{tm(c.titre)}</Link>}
              </h2>
              <p className="mt-1 text-[0.9375rem] text-subtle">{tm(c.texte)}</p>
              {c.reserve && (!me || ferme) && (
                <p className="mt-2 flex items-start gap-1.5 text-sm text-subtle">
                  {ferme && <LockSimple size={16} weight="bold" aria-hidden className="mt-0.5 shrink-0" />}
                  {ferme ? tf('publier.ferme', 'Votre compte ne le permet pas. {raison}', { raison: tm(c.reserve) }) : tm(c.reserve)}
                </p>
              )}
            </div>
            {!ferme && <ArrowRight size={20} aria-hidden className="mt-1 shrink-0 text-brand-ink" />}
          </li>
        );
      })}
    </ul>
  );
}
