'use client';

import { FileText } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import type { ProjectDetail, StepDetail } from '@/lib/cabinet/types';
import { useDictionary } from '@/lib/content/use-dictionary';

/**
 * Documents d'une étape : ceux qu'un dossier demande vraiment, et ceux déjà envoyés. Un fichier ne dit pas à quelle pièce il répond : rien
 * n'est donc dit « manquant » ni « validé », seulement « à compléter » quand rien n'est encore envoyé.
 */
export function DocumentsEtape({ step, documents }: { step: StepDetail; documents: ProjectDetail['documents'] }) {
  const { t: tf } = useDictionary();
  const envoyes = documents.filter((d) => d.step === step.key);
  const attendus = step.requiredDocuments ?? [];
  if (!envoyes.length && !attendus.length) return null;
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-page p-4">
      {attendus.map((a) => (
        <div key={a.leadId}>
          <h4 className="font-sans font-semibold tracking-normal text-brand-ink">{tf('projet.pieces.attendues', 'Pièces demandées, dossier {reference}', { reference: a.reference })}</h4>
          <ul className="mt-1 list-disc ps-5 text-ink">{a.items.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="mt-1.5 text-sm text-subtle">{a.toComplete ? tf('projet.pieces.a_completer', 'À compléter : aucune pièce envoyée pour l’instant.') : tf('projet.pieces.envoyees_n', 'Fichiers envoyés : {n}. Vérifiez que tout y est.', { n: a.sent })}</p>
          <Link href={a.href} className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline">{a.toComplete ? tf('projet.pieces.deposer', 'Déposer mes pièces') : tf('projet.pieces.ouvrir', 'Ouvrir le dossier')}</Link>
        </div>
      ))}
      {envoyes.length > 0 && (
        <div>
          <h4 className="font-sans font-semibold tracking-normal text-brand-ink">{tf('projet.pieces.envoyes', 'Documents envoyés')}</h4>
          <ul>
            {envoyes.map((d) => (
              <li key={d.id}><Link href={d.href} className="flex min-h-11 items-center gap-2 text-brand-ink underline-offset-4 hover:underline"><FileText size={18} aria-hidden className="shrink-0 text-subtle" /> <span className="[overflow-wrap:anywhere]">{d.filename}</span></Link></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
