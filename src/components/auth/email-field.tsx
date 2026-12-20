'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Input, TextField } from '@heroui/react';
import { Label } from '@/components/ui/field-label';
import { FieldError } from '@/components/forms/field-error';
import { useState } from 'react';
import { suggestEmail } from '@/lib/email-typo';

/** Email avec proposition de correction d'une faute de frappe dans le domaine (« gmial.com »), affichée en sortie de champ. */
export function EmailField({ value, onChange, className, label }: { value: string; onChange: (v: string) => void; className?: string; label?: string }) {
  const { t: tf } = useDictionary();
  const shownLabel = label ?? tf('form.compte.email', 'Email');
  const [suggestion, setSuggestion] = useState<string | null>(null);
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      <TextField
        name="email"
        type="email"
        isRequired
        autoComplete="email"
        value={value}
        onChange={(v) => {
          onChange(v);
          if (suggestion) setSuggestion(null);
        }}
        onBlur={() => setSuggestion(suggestEmail(value))}
        className="w-full"
      >
        <Label>{shownLabel}</Label>
        <Input placeholder={tf('form.compte.vous_exemple_ma', 'vous@exemple.ma')} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <FieldError />
      </TextField>
      {suggestion && (
        <p role="status" className="text-sm text-subtle">
          {tf('form.compte.vouliez_vous_dire', 'Vouliez-vous dire')}{' '}<strong className="text-ink">{suggestion}</strong> ?{' '}
          <button
            type="button"
            className="min-h-11 px-1 font-semibold text-brand-ink underline"
            onClick={() => {
              onChange(suggestion);
              setSuggestion(null);
            }}
          >
            {tf('form.compte.corriger', 'Corriger')}</button>
        </p>
      )}
    </div>
  );
}
