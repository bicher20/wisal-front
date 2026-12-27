import { Handshake } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { LEAD_TYPE, leadRubricLabel, type MyLead } from '@/lib/account';
import { formatDate } from '@/lib/format';
import { useDictionary } from '@/lib/content/use-dictionary';
import { PastilleEtape } from './suivi-demande';

export function LeadRow({ lead }: { lead: MyLead }) {
  const { t: tf } = useDictionary();
  const step = lead.step ?? lead.status;
  return (
    <li className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-4 hover:bg-page">
      <div className="min-w-0 max-w-full">
        <p className="break-words font-semibold text-ink">
          <Link href={`/espace/demandes/${lead.id}`} className="after:absolute after:inset-0 after:content-['']">
            {lead.title || LEAD_TYPE[lead.type] || lead.type}
          </Link>
        </p>
        <p className="text-sm text-subtle">
          {leadRubricLabel(lead)}{' ' + tf('espace.menu.ref', '· Réf.') + ' '}{lead.reference} · {formatDate(lead.createdAt)}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {/* L'étape peut être plus loin (une réponse d'un professionnel) alors qu'un autre accord attend encore */}
        {lead.consentAsked && step !== 'consent_requested' && step !== 'closed' && step !== 'cancelled' && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-sm font-semibold text-warning">
            <Handshake size={16} aria-hidden />
            {tf('suivi.accord_pastille', 'Votre accord est attendu')}
          </span>
        )}
        <PastilleEtape step={step} />
      </div>
    </li>
  );
}
