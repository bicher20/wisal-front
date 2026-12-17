import type { OrderStatus } from '@/lib/lab/types';

const TONE: Record<OrderStatus, string> = {
  sent: 'bg-page text-subtle',
  received: 'bg-brand-soft text-brand-ink',
  in_production: 'bg-brand-soft text-brand-ink',
  try_in: 'bg-brand-soft text-brand-ink',
  shipped: 'bg-ok-soft text-ok',
  delivered: 'bg-ok-soft text-ok',
  cancelled: 'bg-page text-subtle-2 line-through',
};

export function StatusBadge({ status, label }: { status: OrderStatus; label: string }) {
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[status]}`}>{label}</span>;
}

export const STEPS: OrderStatus[] = ['sent', 'received', 'in_production', 'try_in', 'shipped', 'delivered'];
