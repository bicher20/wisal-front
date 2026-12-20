import { ShieldCheck } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import { dict } from '@/lib/content/dictionary';

/** Mise en page des écrans de connexion : formulaire centré + rappel des garanties à côté sur ordinateur. */
export async function AuthShell({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  // Encadré des garanties : textes modifiables dans l'admin (Libellés et listes > Formulaires et filtres)
  const { t: tf } = await dict();
  return (
    <div className="mx-auto grid max-w-[1180px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-12 lg:py-14">
      <div className="mx-auto w-full max-w-[540px] rounded-[1.75rem] bg-card p-6 shadow-raised sm:p-9 lg:mx-0 lg:justify-self-end">
        <h1 className="text-[1.875rem] font-bold leading-tight text-brand-ink sm:text-[2.25rem]">{title}</h1>
        {subtitle && <p className="mt-2 text-[1.0625rem] text-subtle">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </div>
      <aside className="hidden overflow-hidden rounded-[2rem] bg-navy text-white lg:block lg:self-start">
        <div className="relative aspect-[16/10]">
          <Image src="/illustrations/cabinet.svg" alt="" fill unoptimized sizes="420px" className="object-cover" />
        </div>
        <div className="p-7">
        <p className="font-display text-xl font-semibold text-white">{tf('form.compte.un_compte_toutes_les_rubriques', 'Un compte, toutes les rubriques')}</p>
        <ul className="mt-4 grid gap-3 text-[0.9375rem] text-navy-soft">
          {[tf('form.compte.garantie_demandes', 'Suivez vos demandes et échangez avec l’équipe Wisal'), tf('form.compte.garantie_alertes', 'Sauvegardez des annonces et recevez des alertes'), tf('form.compte.garantie_annonces', 'Publiez vos annonces gratuitement'), tf('form.compte.garantie_donnees', 'Vos données sont protégées et ne sont jamais revendues')].map((t) => (
            <li key={t} className="flex gap-2">
              <ShieldCheck size={20} weight="fill" className="mt-px shrink-0 text-teal" aria-hidden />
              {t}
            </li>
          ))}
        </ul>
        </div>
      </aside>
    </div>
  );
}
