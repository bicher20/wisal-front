import Link from 'next/link';

/** Logo officiel Wisal.ma (charte du client), version vectorielle sans slogan pour l'en-tête. */
export function Logo({ className = '', variant = 'couleur' }: { className?: string; variant?: 'couleur' | 'blanc' }) {
  return (
    <Link href="/" aria-label="Wisal.ma, accueil" className={`inline-flex shrink-0 items-center ${className}`}>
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
