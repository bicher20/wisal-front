'use client';

import { InputOTP, Label } from '@heroui/react';

/** Code à 6 chiffres (email ou application d'authentification). Collage et remplissage automatique iOS/Android pris en charge. */
export function OtpField({ value, onChange, label = 'Code à 6 chiffres', onComplete }: { value: string; onChange: (v: string) => void; label?: string; onComplete?: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <InputOTP maxLength={6} value={value} onChange={onChange} onComplete={onComplete} autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="^[0-9]*$">
        <InputOTP.Group>
          {[0, 1, 2].map((i) => (
            <InputOTP.Slot key={i} index={i} className="size-12 text-lg" />
          ))}
        </InputOTP.Group>
        <InputOTP.Separator />
        <InputOTP.Group>
          {[3, 4, 5].map((i) => (
            <InputOTP.Slot key={i} index={i} className="size-12 text-lg" />
          ))}
        </InputOTP.Group>
      </InputOTP>
    </div>
  );
}
