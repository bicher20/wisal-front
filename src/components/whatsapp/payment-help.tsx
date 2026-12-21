'use client';

import { EnvelopeSimple, Phone } from '@phosphor-icons/react/dist/ssr';
import { useDictionary } from '@/lib/content/use-dictionary';
import { useSiteInfo } from '@/lib/site/context';
import { whatsappHref } from '@/lib/site/whatsapp';
import { WhatsAppGlyph } from './whatsapp-glyph';

/**
 * Paiement par virement et aide au paiement (décision du 21/12/2026) : coordonnées bancaires communiquées UNIQUEMENT
 * sur demande (e-mail ou téléphone, aucun RIB affiché), et bouton « Payer ou poser une question via WhatsApp » avec un
 * message qui cite ce qui est réglé. Affiché là où le virement est proposé (Fournitures, packs de crédits, formations)
 * et sur les pages de commande et de retour de paiement. Textes : dictionnaire ; numéro et e-mail : réglages.
 */
export function PaymentHelp({ subject, reference, transfer = true, className = '' }: { subject?: string; reference?: string; transfer?: boolean; className?: string }) {
  const info = useSiteInfo();
  const { t: tf } = useDictionary();
  if (!info) return null;
  const { contact, whatsapp: wa } = info;
  const href = wa?.paymentButton ? whatsappHref(wa, subject ? { kind: 'payment', titre: subject } : { kind: 'order', reference }) : null;
  return (
    <div data-e2e="aide-paiement" className={`rounded-xl border border-line bg-page p-4 text-sm ${className}`}>
      {transfer && (
        <p className="text-ink">
          <strong className="font-semibold">{tf('site.paiement.virement_titre', 'Paiement par virement :')}</strong>{' '}
          {tf('site.paiement.virement_sur_demande', 'les coordonnées bancaires vous sont communiquées uniquement sur demande, par e-mail ou par téléphone. Wisal ne vous demandera jamais de payer sur un compte au nom d’une autre société que {societe}.', { societe: info.company.name })}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer" data-e2e="whatsapp-paiement" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#25D366] px-4 font-semibold text-[#0b3d1f] hover:brightness-95">
            <WhatsAppGlyph size={20} />
            {tf('site.paiement.payer_whatsapp', 'Payer ou poser une question via WhatsApp')}
          </a>
        )}
        <a href={contact.phoneHref} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-4 font-semibold text-ink hover:border-line-strong">
          <Phone size={18} aria-hidden />
          <span dir="ltr">{contact.phone}</span>
        </a>
        <a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-4 font-semibold text-ink hover:border-line-strong">
          <EnvelopeSimple size={18} aria-hidden />
          {contact.email}
        </a>
      </div>
      <p className="mt-2 text-xs text-subtle">{tf('site.paiement.horaires_equipe', 'Équipe disponible {horaires}.', { horaires: contact.hours.fr })}</p>
    </div>
  );
}
