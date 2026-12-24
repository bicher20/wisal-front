'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { useId, useRef, useState } from 'react';
import { formatTeeth, LOWER_DECIDUOUS, LOWER_PERMANENT, toothLabel, UPPER_DECIDUOUS, UPPER_PERMANENT } from '@/lib/lab/teeth';
import { GroupeGarde } from '@/components/forms/form';
import { onRadioKeys } from '@/lib/radio-keys';

type Props = {
  value: number[];
  onChange: (teeth: number[]) => void;
  /** Lecture seule (détail d'un bon) */
  readOnly?: boolean;
  label?: string;
  error?: string | null;
};

/** Taille du dessin selon la dent : molaires plus larges que les incisives. */
function radius(n: number): number {
  const p = n % 10;
  const deciduous = n >= 50;
  if (deciduous) return p >= 4 ? 14 : 11;
  if (p >= 6) return 16;
  if (p >= 4) return 13.5;
  if (p === 3) return 12.5;
  return 11.5;
}

/** Positions des dents sur deux arcades en demi-ellipse (côté droit du patient à gauche de l'écran, convention des schémas dentaires). */
function layout(arch: number[], upper: boolean) {
  const cx = 200;
  const rx = 165;
  const ry = 150;
  const cy = upper ? 185 : 235;
  const n = arch.length;
  return arch.map((tooth, i) => {
    const t = (Math.PI * (i + 0.5)) / n; // 0 → π
    const angle = Math.PI - t;
    const x = cx + rx * Math.cos(angle);
    const y = upper ? cy - ry * Math.sin(angle) : cy + ry * Math.sin(angle);
    return { tooth, x, y };
  });
}

/**
 * Schéma dentaire FDI cliquable et utilisable au clavier :
 * chaque dent est une case à cocher (Tab pour entrer, flèches pour se déplacer, Espace ou Entrée pour cocher).
 */
export function ToothChart({ value, onChange, readOnly = false, label: labelProp, error }: Props) {
  const { t: tf } = useDictionary();
  const label = labelProp ?? tf('espace.labo.dents_concernees', 'Dents concernées');
  const [deciduous, setDeciduous] = useState(() => value.some((t) => t >= 50));
  const [focus, setFocus] = useState(0);
  const refs = useRef<(SVGGElement | null)[]>([]);
  const labelId = useId();
  const descId = useId();
  const upper = deciduous ? UPPER_DECIDUOUS : UPPER_PERMANENT;
  const lower = deciduous ? LOWER_DECIDUOUS : LOWER_PERMANENT;
  const points = [...layout(upper, true), ...layout(lower, false)];
  const selected = new Set(value);

  const toggle = (t: number) => {
    if (readOnly) return;
    onChange(selected.has(t) ? value.filter((x) => x !== t) : [...value, t].sort((a, b) => a - b));
  };
  const move = (to: number) => {
    const i = (to + points.length) % points.length;
    setFocus(i);
    refs.current[i]?.focus();
  };

  // Une seule dentition est affichée à la fois : les dents choisies sont gardées d'un bloc, pas dent par dent
  return (
    <GroupeGarde nom={label} value={value} onChange={onChange}>
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span id={labelId} className="text-sm font-medium text-ink">
          {label}
        </span>
        {!readOnly && (
          <div role="radiogroup" onKeyDown={onRadioKeys} aria-required aria-label={tf('site.labo.dentition', 'Dentition')} className="flex rounded-full bg-page p-1 text-xs">
            {[
              [false, tf('site.labo.dentition_permanente', 'Permanente')],
              [true, tf('site.labo.dentition_temporaire', 'Temporaire')],
            ].map(([v, l]) => (
              <button
                key={String(v)}
                type="button"
                role="radio"
                aria-checked={deciduous === v}
                tabIndex={deciduous === v ? 0 : -1}
                onClick={() => {
                  setDeciduous(v as boolean);
                  setFocus(0);
                }}
                className={`h-8 rounded-full px-3 font-medium ${deciduous === v ? 'bg-card text-ink shadow-card' : 'text-subtle hover:text-ink'}`}
              >
                {l as string}
              </button>
            ))}
          </div>
        )}
      </div>
      <svg
        viewBox="0 0 400 420"
        role="group"
        aria-labelledby={labelId}
        aria-describedby={descId}
        className="mx-auto w-full max-w-[420px] select-none touch-manipulation"
      >
        <text x="200" y="205" textAnchor="middle" className="fill-subtle-2 text-[11px]">
          {tf('site.labo.droite_du_patient_gauche', 'Droite du patient ←  → Gauche')}</text>
        <text x="200" y="120" textAnchor="middle" className="fill-subtle-2 text-[12px] font-semibold">
          {tf('site.labo.maxillaire', 'Maxillaire')}</text>
        <text x="200" y="310" textAnchor="middle" className="fill-subtle-2 text-[12px] font-semibold">
          {tf('site.labo.mandibule', 'Mandibule')}</text>
        {points.map(({ tooth, x, y }, i) => {
          const on = selected.has(tooth);
          const r = radius(tooth);
          return (
            <g
              key={tooth}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role={readOnly ? 'img' : 'checkbox'}
              aria-checked={readOnly ? undefined : on}
              aria-label={`${toothLabel(tooth)}${readOnly && on ? tf('espace.labo.dent_concernee', ' (concernée)') : ''}`}
              tabIndex={readOnly ? -1 : i === focus ? 0 : -1}
              onClick={() => {
                setFocus(i);
                toggle(tooth);
              }}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  toggle(tooth);
                } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  move(i + 1);
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  move(i - 1);
                } else if (e.key === 'Home') {
                  e.preventDefault();
                  move(0);
                } else if (e.key === 'End') {
                  e.preventDefault();
                  move(points.length - 1);
                }
              }}
              className={`outline-none ${readOnly ? '' : 'cursor-pointer'} [&:focus-visible>circle]:stroke-[var(--focus)] [&:focus-visible>circle]:stroke-[3]`}
            >
              <circle
                cx={x}
                cy={y}
                r={r}
                className={on ? 'fill-[var(--accent)] stroke-[var(--accent)]' : 'fill-[var(--surface)] stroke-[var(--field-border)]'}
                strokeWidth={1.5}
              />
              <text x={x} y={y + 3.5} textAnchor="middle" className={`pointer-events-none text-[10px] font-semibold ${on ? 'fill-white' : 'fill-[var(--foreground)]'}`}>
                {tooth}
              </text>
            </g>
          );
        })}
      </svg>
      <p id={descId} className="text-sm text-subtle" aria-live="polite">
        {value.length ? (
          <>
            {tf('site.labo.selection', 'Sélection :') + ' '}<strong className="text-ink">{formatTeeth(value)}</strong>
            {!readOnly && (
              <button type="button" onClick={() => onChange([])} className="ml-2 font-semibold text-brand-ink hover:underline">
                {tf('site.labo.effacer', 'Effacer')}</button>
            )}
          </>
        ) : readOnly ? (
          tf('site.labo.aucune_dent_precisee_arcade_entiere', 'Aucune dent précisée (arcade entière).')
        ) : (
          tf('site.labo.touchez_les_dents_concernees', 'Touchez les dents concernées (numérotation FDI). Au clavier : flèches puis Espace.')
        )}
      </p>
      {error && (
        <p data-erreur role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
    </GroupeGarde>
  );
}
