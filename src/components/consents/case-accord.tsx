'use client';

import { Checkbox } from '@heroui/react';
import type { ReactNode } from 'react';

/**
 * Case d'accord : partenaire, professionnel, conditions. Toujours décochée à l'ouverture, et jamais recochée par le site
 * (`data-accord`, lu par src/lib/kept-input.ts) : après une session expirée, la personne la recoche elle-même (24/12/2026).
 * Toute case d'accord du site passe par ce composant, un test le vérifie (cases-accord.test.ts).
 */
export function CaseAccord({ checked, onChange, children, className, ...rest }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; className?: string; isRequired?: boolean; isDisabled?: boolean }) {
  return (
    <div data-accord="" className={className}>
      <Checkbox isSelected={checked} onChange={onChange} {...rest}>
        <Checkbox.Content className="items-start text-sm text-subtle">
          <Checkbox.Control className="mt-0.5">
            <Checkbox.Indicator />
          </Checkbox.Control>
          <span>{children}</span>
        </Checkbox.Content>
      </Checkbox>
    </div>
  );
}
