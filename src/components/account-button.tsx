'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Bell, CaretDown, ChatCircleText, Gauge, SignOut, UserCircle, UsersThree } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePopover } from '@/components/ui/use-popover';
import { SWITCH_ACCOUNT } from '@/components/auth/session-ouverte';
import { loginHrefFrom, requestLogout, useMe } from '@/lib/session';

/**
 * « Se connecter » pour un visiteur ; une fois connecté, menu du compte (prénom ▾) : Mon espace, Messages,
 * Notifications, Profil et sécurité, Se déconnecter (benchmark Leboncoin, Airbnb, Doctolib : déconnexion en 2 clics).
 */
export function AccountButton({ className = '' }: { className?: string }) {
  const { t: tf } = useDictionary();
  const { data: me, isPending } = useMe();
  const router = useRouter();
  const pop = usePopover();
  if (isPending) return <span className={`inline-block h-10 w-28 animate-pulse rounded-full bg-card ${className}`} aria-hidden />;
  if (!me)
    return (
      <Link href="/connexion" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); router.push(loginHrefFrom(location.pathname + location.search)); }} className={`whitespace-nowrap rounded-full px-2 py-2.5 text-sm font-semibold text-brand-ink hover:bg-page xl:px-3 ${className}`}>
        {tf('site.commun.se_connecter', 'Se connecter')}</Link>
    );
  const item = 'flex h-11 items-center gap-3 rounded-xl px-3 text-[0.9375rem] font-medium text-ink hover:bg-page';
  return (
    <div className={`relative ${className}`}>
      <button type="button" {...pop.triggerProps} aria-label={tf('site.commun.menu_du_compte', 'Menu du compte de {prenom}', { prenom: me.firstName || '' })} className="inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-brand-ink hover:bg-page 2xl:gap-2 2xl:px-3">
        <UserCircle size={22} aria-hidden />
        {me.firstName || tf('site.commun.mon_espace', 'Mon espace')}
        <CaretDown size={14} aria-hidden />
      </button>
      {pop.open && (
        <div {...pop.panelProps} className="absolute right-0 top-12 z-40 grid w-60 gap-0.5 rounded-[1.25rem] border border-line bg-card p-2 shadow-float">
          <Link href="/espace" onClick={() => pop.close()} className={item}><Gauge size={20} aria-hidden />{tf('site.commun.mon_espace', 'Mon espace')}</Link>
          <Link href="/espace/messages" onClick={() => pop.close()} className={item}><ChatCircleText size={20} aria-hidden />{tf('site.commun.messages', 'Messages')}</Link>
          <Link href="/espace/notifications" onClick={() => pop.close()} className={item}><Bell size={20} aria-hidden />{tf('site.commun.notifications', 'Notifications')}</Link>
          <Link href="/espace/profil" onClick={() => pop.close()} className={item}><UserCircle size={20} aria-hidden />{tf('site.commun.profil_et_securite', 'Profil et sécurité')}</Link>
          <Link href={SWITCH_ACCOUNT} onClick={() => pop.close()} className={item}><UsersThree size={20} aria-hidden />{tf('site.commun.changer_de_compte', 'Changer de compte')}</Link>
          <hr className="my-1 border-line" />
          <button type="button" onClick={() => { pop.close(); void requestLogout(); }} className={`${item} w-full text-left`}><SignOut size={20} aria-hidden />{tf('site.commun.se_deconnecter', 'Se déconnecter')}</button>
        </div>
      )}
    </div>
  );
}
