import { Suspense } from 'react';
import { CompareTray } from '@/components/equip/compare-tray';

export default function EquipLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <CompareTray />
      </Suspense>
    </>
  );
}
