'use client';

import { FieldError, Input, Label, TextField } from '@heroui/react';

/**
 * Coordonnées d'un visiteur sans compte (nom, téléphone, email) et piège à robots « website »
 * (invisible, ignoré par les lecteurs d'écran ; l'API répond comme un succès sans rien créer s'il est rempli).
 */
export function GuestContactFields({ className = '' }: { className?: string }) {
  return (
    <>
      <TextField name="name" isRequired minLength={2} maxLength={120} autoComplete="name" className={className}>
        <Label>Nom complet</Label>
        <Input />
        <FieldError />
      </TextField>
      <TextField name="phone" type="tel" isRequired autoComplete="tel" className={className}>
        <Label>Téléphone</Label>
        <Input placeholder="Ex. : 06 12 34 56 78" />
        <FieldError />
      </TextField>
      <TextField name="email" type="email" isRequired autoComplete="email" className={className}>
        <Label>Email</Label>
        <Input placeholder="vous@exemple.ma" />
        <FieldError />
      </TextField>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Site web
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
    </>
  );
}

/** Champs invité extraits d'un formulaire (piège inclus seulement s'il est rempli). */
export function guestContactFrom(f: Record<string, unknown>) {
  const s = (k: string) => (typeof f[k] === 'string' ? (f[k] as string) : '');
  return { name: s('name'), email: s('email'), phone: s('phone'), ...(s('website') ? { website: s('website') } : {}) };
}
