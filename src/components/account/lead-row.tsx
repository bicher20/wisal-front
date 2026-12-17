import { LEAD_STATUS, LEAD_TYPE, RUBRIC_LABEL, type MyLead } from '@/lib/account';
import { formatDate } from '@/lib/format';

export function LeadRow({ lead }: { lead: MyLead }) {
  const st = LEAD_STATUS[lead.status];
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{lead.title || LEAD_TYPE[lead.type] || lead.type}</p>
        <p className="text-xs text-subtle">
          {RUBRIC_LABEL[lead.rubric] ?? lead.rubric} · Réf. {lead.reference} · {formatDate(lead.createdAt)}
        </p>
      </div>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
    </li>
  );
}
