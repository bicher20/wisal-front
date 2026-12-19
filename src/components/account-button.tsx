'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { UserCircle } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { loginHrefFrom, useMe } from '@/lib/session';

/** « Se connecter » pour un visiteur, « Mon espace » une fois connecté. */
export function AccountButton({ className = '' }: { className?: string }) {
  const { t: tf } = useDictionary();
  const { data: me, isPending } = useMe();
  const router = useRouter();
  if (isPending) return <span className={`inline-block h-10 w-28 animate-pulse rounded-xl bg-page ${className}`} aria-hidden />;
  if (!me)
    return (
      <Link href="/connexion" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); router.push(loginHrefFrom(location.pathname + location.search)); }} className={`rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-page ${className}`}>
        {tf('site.commun.se_connecter', 'Se connecter')}</Link>
    );
  return (
    <Link href="/espace" className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-page ${className}`}>
      <UserCircle size={22} aria-hidden />
      {me.firstName || tf('site.commun.mon_espace', 'Mon espace')}
    </Link>
  );
}
