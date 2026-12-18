import Link from 'next/link';
import { LEAD_STATUS, LEAD_TYPE, RUBRIC_LABEL, type MyLead } from '@/lib/account';
import { formatDate } from '@/lib/format';

export function LeadRow({ lead }: { lead: MyLead }) {
  const st = LEAD_STATUS[lead.status];
  return (
    <li className="relative flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-page">
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">
          <Link href={`/espace/demandes/${lead.id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {lead.title || LEAD_TYPE[lead.type] || lead.type}
          </Link>
        </p>
        <p className="text-xs text-subtle">
          {RUBRIC_LABEL[lead.rubric] ?? lead.rubric} · Réf. {lead.reference} · {formatDate(lead.createdAt)}
        </p>
      </div>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
    </li>
  );
}
