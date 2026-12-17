'use client';

import { UserCircle } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useMe } from '@/lib/session';

/** « Se connecter » pour un visiteur, « Mon espace » une fois connecté. */
export function AccountButton({ className = '' }: { className?: string }) {
  const { data: me, isPending } = useMe();
  if (isPending) return <span className={`inline-block h-10 w-28 animate-pulse rounded-xl bg-page ${className}`} aria-hidden />;
  if (!me)
    return (
      <Link href="/connexion" className={`rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-page ${className}`}>
        Se connecter
      </Link>
    );
  return (
    <Link href="/espace" className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-page ${className}`}>
      <UserCircle size={22} aria-hidden />
      {me.firstName || 'Mon espace'}
    </Link>
  );
}
