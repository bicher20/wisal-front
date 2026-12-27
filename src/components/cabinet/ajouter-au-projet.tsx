'use client';

import { Check, FolderPlus } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { usePopover } from '@/components/ui/use-popover';
import { useProjetAdresse } from '@/lib/cabinet/adresse';
import { concerne, projetsOuverts, useAjout, useProjet, useProjets } from '@/lib/cabinet/api';
import type { RefKind } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';
import { loginHref, useMe } from '@/lib/session';

const STYLE = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-line-strong bg-card px-4 text-sm font-semibold text-brand-ink hover:bg-page disabled:opacity-60';

/**
 * « Ajouter à mon projet » sur une fiche. Un seul projet (ou celui de l'adresse) : un geste ; plusieurs : un petit menu ;
 * aucun : la création, où la fiche entre d'emblée. Pas proposé aux comptes qui n'ont pas de cabinet à monter.
 */
export function AjouterAuProjet({ kind, refId }: { kind: Extract<RefKind, 'listing' | 'product' | 'professional'>; refId: string }) {
  const { t: tf } = useDictionary();
  const pathname = usePathname();
  const { data: me, isPending } = useMe();
  const q = useProjets();
  const adresse = useProjetAdresse();
  const projets = projetsOuverts(q.data?.items);
  const vise = projets.find((p) => p.id === adresse) ?? (projets.length === 1 ? projets[0] : undefined);
  const detail = useProjet(vise?.id ?? null);
  const [ajoute, setAjoute] = useState<string | null>(null);
  const ajout = useAjout(setAjoute);
  const menu = usePopover();
  const dedans = ajoute ?? (detail.data?.steps.some((s) => s.items.some((i) => i.kind === kind && i.refId === refId)) ? vise!.id : null);
  const texte = <><FolderPlus size={18} aria-hidden /> {tf('projet.fiche.ajouter', 'Ajouter à mon projet')}</>;
  // Place gardée pendant la lecture du compte : la fiche ne bouge pas
  if (isPending || (me && q.isPending)) return <span aria-hidden className={`${STYLE} invisible`}>{texte}</span>;
  if (!me) return <Link href={loginHref(pathname)} className={STYLE}>{texte}</Link>;
  if (dedans)
    return (
      <Link href={`/espace/projets/${dedans}`} className={STYLE}>
        <Check size={18} weight="bold" aria-hidden className="text-ok" /> <span role="status">{tf('projet.fiche.dedans', 'Dans mon projet')}</span>
      </Link>
    );
  if (!projets.length) return q.data && concerne(me.accountType) ? <Link href={`/espace/projets/nouveau?ajouter=${kind}:${refId}`} className={STYLE}>{texte}</Link> : null;
  const ajouter = (projet: string) => ajout.mutate({ projet, item: { kind, refId } });
  if (vise) return <button type="button" disabled={ajout.isPending} onClick={() => ajouter(vise.id)} className={STYLE}>{texte}</button>;
  return (
    <div className="relative">
      <button type="button" {...menu.triggerProps} disabled={ajout.isPending} className={STYLE}>{texte}</button>
      {menu.open && (
        <div {...menu.panelProps} className="absolute left-0 top-12 z-20 w-72 max-w-[calc(100vw-2rem)] rounded-[1.25rem] bg-card p-2 shadow-raised">
          <p className="px-3 py-1.5 text-sm text-subtle">{tf('projet.fiche.lequel', 'À quel projet ?')}</p>
          {projets.map((p) => (
            <button key={p.id} type="button" onClick={() => { menu.close(true); ajouter(p.id); }} className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-[0.9375rem] font-medium text-brand-ink hover:bg-page">{p.name}</button>
          ))}
        </div>
      )}
    </div>
  );
}
