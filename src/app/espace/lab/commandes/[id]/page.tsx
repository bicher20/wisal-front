import { Suspense } from 'react';
import { OrderDetailView } from '@/components/lab/order-detail';

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <OrderDetailView />
    </Suspense>
  );
}
