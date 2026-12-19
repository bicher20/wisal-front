import { ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import { dict } from '@/lib/content/dictionary';

/** Mise en page des écrans de connexion : formulaire centré + rappel des garanties à côté sur ordinateur. */
export async function AuthShell({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  // Encadré des garanties : textes modifiables dans l'admin (Libellés et listes > Formulaires et filtres)
  const { t: tf } = await dict();
  return (
    <div className="mx-auto grid max-w-[1100px] gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_380px] lg:py-16">
      <div className="mx-auto w-full max-w-[440px] lg:mx-0">
        <h1 className="text-3xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="mt-2 text-subtle">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
      <aside className="hidden rounded-[var(--radius)] border border-line bg-card p-6 lg:block lg:self-start">
        <p className="font-display text-lg font-bold text-ink">{tf('form.compte.un_compte_toutes_les_rubriques', 'Un compte, toutes les rubriques')}</p>
        <ul className="mt-4 grid gap-3 text-sm text-subtle">
          {[tf('form.compte.garantie_demandes', 'Suivez vos demandes et échangez avec l’équipe Wisal'), tf('form.compte.garantie_alertes', 'Sauvegardez des annonces et recevez des alertes'), tf('form.compte.garantie_annonces', 'Publiez vos annonces gratuitement'), tf('form.compte.garantie_donnees', 'Vos données sont protégées et ne sont jamais revendues')].map((t) => (
            <li key={t} className="flex gap-2">
              <ShieldCheck size={18} className="mt-px shrink-0 text-ok" aria-hidden />
              {t}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
