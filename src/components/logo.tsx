import { dict } from '@/lib/content/dictionary';
import Link from 'next/link';

/** Logo officiel Wisal.ma (charte du client), version vectorielle sans slogan pour l'en-tête. */
export async function Logo({ className = '', variant = 'couleur' }: { className?: string; variant?: 'couleur' | 'blanc' }) {
  const { t: tf } = await dict();
  return (
    <Link href="/" aria-label={tf('site.commun.wisal_ma_accueil', 'Wisal.ma, accueil')} className={`inline-flex min-h-11 shrink-0 items-center ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG statique, net à toutes les tailles */}
      <img
        src={variant === 'blanc' ? '/brand/wisal-logo-compact-blanc.svg' : '/brand/wisal-logo-compact.svg'}
        alt=""
        width={152}
        height={32}
        className="h-7 w-auto sm:h-8"
      />
    </Link>
  );
}
