import { ShieldCheck } from '@phosphor-icons/react/dist/ssr';

/** Mise en page des écrans de connexion : formulaire centré + rappel des garanties à côté sur ordinateur. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1100px] gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_380px] lg:py-16">
      <div className="mx-auto w-full max-w-[440px] lg:mx-0">
        <h1 className="text-3xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="mt-2 text-subtle">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
      <aside className="hidden rounded-[var(--radius)] border border-line bg-card p-6 lg:block lg:self-start">
        <p className="font-display text-lg font-bold text-ink">Un compte, toutes les rubriques</p>
        <ul className="mt-4 grid gap-3 text-sm text-subtle">
          {['Suivez vos demandes et échangez avec l’équipe Wisal', 'Sauvegardez des annonces et recevez des alertes', 'Publiez vos annonces gratuitement', 'Vos données restent au Maroc et ne sont jamais revendues'].map((t) => (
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
