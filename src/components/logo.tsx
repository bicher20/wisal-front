import Link from 'next/link';

/** Logo provisoire (mot-symbole) en attendant la charte finale de la piste B. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link href="/" aria-label="Wisal, accueil" className={`font-display text-2xl font-bold tracking-tight text-ink ${className}`}>
      wisal<span className="text-brand">.</span>
    </Link>
  );
}
