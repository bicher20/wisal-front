import { Suspense } from 'react';
import { Thread } from './thread';

export default function Page() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius)] bg-card" />}>
      <Thread />
    </Suspense>
  );
}
