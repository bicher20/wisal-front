'use client';

import { useEffect, useRef } from 'react';
import type { Accords } from '@/lib/consents';
import { useDictionary } from '@/lib/content/use-dictionary';
import { CaseAccord } from './case-accord';

/** Accords facultatifs d'un formulaire de demande : une case décochée par destinataire nommé, avec le texte de l'API tel quel. */
export function AccordsFormulaire({ accords, className = '' }: { accords: Accords; className?: string }) {
  const { t: tf } = useDictionary();
  const alert = useRef<HTMLParagraphElement>(null);
  const { changed, offers } = accords;
  useEffect(() => {
    if (!changed) return;
    alert.current?.scrollIntoView({ block: 'center' });
    alert.current?.focus({ preventScroll: true });
  }, [changed]);
  if (accords.loading) return <div aria-busy className={`h-10 animate-pulse rounded-xl bg-page ${className}`} />;
  const notice = changed && (
    <p ref={alert} tabIndex={-1} role="alert" className="rounded-xl bg-danger/5 p-3 text-sm text-danger">
      {changed.message} {tf('form.accord.relire', 'Votre demande n’est pas encore envoyée : relisez les cases ci-dessous, puis envoyez-la de nouveau.')}
    </p>
  );
  if (!offers.length)
    return (
      <div className={`flex flex-col gap-3 ${className}`}>
        {notice}
        <p className="text-sm text-subtle">{tf('form.accord.aucun', 'Vos coordonnées ne sont transmises à aucun partenaire sans votre accord.')}</p>
      </div>
    );
  return (
    <fieldset className={`flex flex-col gap-3 ${className}`}>
      <legend className="mb-1 text-sm font-semibold text-ink">{tf('form.accord.titre', 'Partager ma demande (facultatif)')}</legend>
      {notice}
      <p className="text-sm text-subtle">{tf('form.accord.aide', 'Cochez seulement ceux que vous acceptez : les autres ne reçoivent pas vos coordonnées. Vous pourrez changer d’avis ensuite.')}</p>
      {/* Toujours vrai, que le site connaisse ou non une demande précédente : l'API ne garde que les derniers choix */}
      <p className="text-sm text-subtle">{tf('form.accord.remplace', 'Si vous avez déjà envoyé la même demande, vos choix d’aujourd’hui remplacent les accords donnés avant.')}</p>
      {offers.map((o) => (
        <CaseAccord key={o.key} checked={accords.isTicked(o)} onChange={(v) => accords.tick(o, v)}>
          {o.text}
        </CaseAccord>
      ))}
    </fieldset>
  );
}
