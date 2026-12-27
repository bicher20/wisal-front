import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import { LienProjet } from '@/components/cabinet/lien-projet';
import { RubricIcon } from '@/components/ui/rubric-icon';
import { dict } from '@/lib/content/dictionary';
import { etapesSuivantes, type ContexteProjet, type Etape, type Traduire } from '@/lib/projet/etapes';

/**
 * Bloc « Étapes suivantes de votre projet » (lot L-ETAPES) : 3 ou 4 liens vers le besoin suivant, chacun avec la donnée
 * de l'annonce qui le justifie. Les valeurs reprises (montant, ville, surface) ne sont que des paramètres d'URL que la
 * page suivante préremplit et que le visiteur modifie à son gré. Rien n'est affiché s'il n'y a aucune action.
 */
export function EtapesSuivantesVue({ etapes, t }: { etapes: Etape[]; t: Traduire }) {
  if (etapes.length === 0) return null;
  return (
    <section className="mt-10" aria-labelledby="etapes-suivantes" data-testid="etapes-suivantes">
      <h2 id="etapes-suivantes" className="text-xl font-bold text-brand-ink">{t('site.etapes.titre', 'Étapes suivantes de votre projet')}</h2>
      <p className="mt-1 text-sm text-subtle">{t('site.etapes.intro', 'Les informations connues de l’annonce sont reprises sur la page suivante ; vous pouvez les modifier.')}</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {etapes.map((e) => (
          <li key={e.cle} className="sm:last:odd:col-span-2">
            <LienProjet
              href={e.href}
              data-etape={e.cle}
              className="group flex h-full items-start gap-3 rounded-[var(--radius)] bg-card p-4 shadow-card transition-shadow hover:shadow-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <RubricIcon rubric={e.rubrique} size="sm" />
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-subtle">{e.titre}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-brand group-hover:underline">
                  {e.cta}
                  <ArrowRight size={16} weight="bold" className="shrink-0" aria-hidden />
                </span>
                <span className="text-sm text-subtle">{e.raison}</span>
              </span>
            </LienProjet>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Version serveur : textes du dictionnaire (modifiables dans l'admin) et actions calculées depuis l'annonce. */
export async function EtapesSuivantes({ contexte }: { contexte: ContexteProjet }) {
  const { t } = await dict();
  return <EtapesSuivantesVue etapes={etapesSuivantes(contexte, t)} t={t} />;
}
