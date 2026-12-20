'use client';
import { ct } from '@/lib/content/current';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Description, Input, TextField } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { Eye, EyeSlash } from '@phosphor-icons/react/dist/ssr';
import { useState, type ReactNode } from 'react';

/**
 * Mot de passe avec bouton « Afficher / Masquer » (Baymard, NN/g : moins d'erreurs de saisie sur mobile,
 * comme Google, Airbnb et Stripe). Le champ reste de type password par défaut.
 */
export function PasswordField({
  name = 'password',
  label = ct('site.compte.mot_de_passe', 'Mot de passe'),
  autoComplete,
  minLength,
  description,
  value,
  onChange,
  labelExtra,
  className,
  defaultValue,
}: {
  name?: string;
  label?: string;
  autoComplete: 'new-password' | 'current-password';
  minLength?: number;
  description?: ReactNode;
  value?: string;
  onChange?: (v: string) => void;
  labelExtra?: ReactNode;
  className?: string;
  defaultValue?: string;
}) {
  const { t: tf } = useDictionary();
  const [shown, setShown] = useState(false);
  const controlled = onChange ? { value, onChange } : { defaultValue };
  return (
    <TextField name={name} type={shown ? 'text' : 'password'} isRequired minLength={minLength} autoComplete={autoComplete} className={className} {...controlled}>
      {labelExtra ? (
        <div className="flex items-center justify-between">
          <Label>{label}</Label>
          {labelExtra}
        </div>
      ) : (
        <Label>{label}</Label>
      )}
      <div className="relative">
        <Input className="w-full pr-24" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-label={shown ? tf('form.compte.masquer_le_mot_de_passe', 'Masquer le mot de passe') : tf('form.compte.afficher_le_mot_de_passe', 'Afficher le mot de passe')}
          className="absolute inset-y-0 right-0 flex min-w-11 items-center gap-1.5 rounded-r-xl px-3 text-sm font-semibold text-brand-ink hover:bg-page focus-visible:outline-2 focus-visible:outline-brand"
        >
          {shown ? <EyeSlash size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          <span>{shown ? tf('form.compte.masquer', 'Masquer') : tf('form.compte.afficher', 'Afficher')}</span>
        </button>
      </div>
      {description && <Description>{description}</Description>}
      <FieldError />
    </TextField>
  );
}
