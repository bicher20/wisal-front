'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Disclosure, Tabs } from '@heroui/react';
import { ArrowRight, Info } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { track } from '@/lib/stats/tracker';
import { formatDuration, formatMad, simulate, toMonths, yearlySummary } from '@/lib/finance/calc';
import type { FinanceMeta } from '@/lib/finance/types';
import { demandeHref, lirePrefillFinance, MONTANT_SIMULATEUR, reglagesQuery, type Reglages } from '@/lib/projet/prefill';
import { GarderSimulation } from '@/components/cabinet/garder-simulation';
import { avecProjet } from '@/lib/cabinet/etapes';
import { DureeField } from './duree-field';
import { RangeField } from './range-field';

type Kind = 'credit' | 'leasing';
/** Durées maximales proposées (mois). */
const MAX_MONTHS: Record<Kind, number> = { credit: 180, leasing: 84 };
const pct = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/**
 * Simulateur crédit / leasing : calcul instantané dans le navigateur avec la même formule que l'API.
 * Préremplissage depuis une fiche d'annonce (bloc « Étapes suivantes ») : `?montant=` et `?objet=`, lus une fois ;
 * le visiteur modifie ensuite librement, et le type de projet est transmis à la demande de financement.
 */
export function Simulator({ meta }: { meta: FinanceMeta }) {
  const { t: tf } = useDictionary();
  const sp = useSearchParams();
  const [prefill] = useState(() => lirePrefillFinance(sp));
  const [kind, setKind] = useState<Kind>(prefill.type ?? 'credit');
  const [amount, setAmount] = useState(prefill.montant ?? 500_000);
  const [down, setDown] = useState(prefill.apport ?? 0);
  const [months, setMonths] = useState(Math.min(toMonths((prefill.duree ?? 84) / 12), MAX_MONTHS[prefill.type ?? 'credit']));
  // Ce que la personne a choisi, ici ou avant d'arriver. Le reste est un exemple de départ : il n'est jamais envoyé comme son choix
  const [chosen, setChosen] = useState({ type: !!prefill.type, montant: prefill.montant !== undefined, duree: prefill.duree !== undefined, apport: prefill.apport !== undefined });
  const own = <T,>(field: keyof typeof chosen, set: (v: T) => void) => (v: T) => {
    setChosen((c) => (c[field] ? c : { ...c, [field]: true }));
    set(v);
  };
  const mid = (k: Kind) => Math.round(((meta.indicativeRates[k].min + meta.indicativeRates[k].max) / 2) * 100) / 100;
  const [rates, setRates] = useState<Record<Kind, number>>({ credit: mid('credit'), leasing: mid('leasing') });
  const [residual, setResidual] = useState(2);
  const rate = rates[kind];
  const safeDown = Math.min(down, amount - 10_000);

  const result = useMemo(
    () => simulate({ type: kind, amount, durationMonths: months, annualRate: rate, downPayment: Math.max(0, safeDown), residualPercent: kind === 'leasing' ? residual : 0 }),
    [kind, amount, months, rate, safeDown, residual],
  );
  const years = useMemo(() => yearlySummary(result.schedule), [result]);
  const range = meta.indicativeRates[kind];
  // Mesure d'audience : une simulation comptée par affichage, au premier réglage du visiteur (pas à l'ouverture)
  const touched = useRef<'init' | 'ready' | 'sent'>('init');
  useEffect(() => {
    if (touched.current === 'init') {
      touched.current = 'ready';
      return;
    }
    if (touched.current === 'sent') return;
    const id = setTimeout(() => {
      touched.current = 'sent';
      track('simulation', { rubrique: 'finance', type: kind });
    }, 1500);
    return () => clearTimeout(id);
  }, [kind, amount, months, rate, safeDown, residual]);
  const reglages: Reglages = {
    type: chosen.type ? kind : undefined,
    montant: chosen.montant ? amount : undefined,
    duree: chosen.duree ? months : undefined,
    apport: chosen.apport ? Math.max(0, safeDown) : undefined,
    objet: prefill.objet,
  };
  const requestHref = avecProjet(demandeHref(reglages), sp.get('projet'));

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section id="simulateur" aria-labelledby="sim-title" className="scroll-mt-24 rounded-[var(--radius)] shadow-card bg-card p-5 sm:p-6">
        <h2 id="sim-title" className="text-xl font-bold text-brand-ink">{tf('site.financement.simulez_votre_financement', 'Simulez votre financement')}</h2>
        {prefill.montant !== undefined && prefill.depuisAnnonce !== false && (
          <p className="mt-1 text-base text-subtle" data-testid="montant-repris">{tf('site.financement.montant_repris_de_l_annonce', 'Montant repris de l’annonce : vous pouvez le modifier.')}</p>
        )}
        {!chosen.montant && <p className="mt-1 text-base text-subtle">{tf('site.financement.exemple_de_depart', 'Exemple de départ : réglez le montant et la durée de votre projet.')}</p>}
        <Tabs selectedKey={kind} onSelectionChange={(k) => {
            const next = k as Kind;
            own('type', setKind)(next);
            setMonths((m) => Math.min(m, MAX_MONTHS[next]));
          }} className="mt-4">
          <Tabs.ListContainer>
            <Tabs.List aria-label={tf('site.financement.type_de_financement', 'Type de financement')} className="w-full">
              <Tabs.Tab id="credit" className="flex-1">
                {tf('site.financement.credit_bancaire', 'Crédit bancaire')}<Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="leasing" className="flex-1">
                {tf('site.financement.leasing', 'Leasing')}<Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
          {/* parcours-13 : un panneau par onglet (aria-controls valide), qui décrit le type de financement choisi */}
          <Tabs.Panel id="credit" className="mt-3 p-0 text-base text-subtle">
            {tf('site.financement.vous_empruntez_et_devenez_proprietaire', 'Vous empruntez et devenez propriétaire tout de suite : adapté au local, à la reprise d’un cabinet ou aux travaux.')}
          </Tabs.Panel>
          <Tabs.Panel id="leasing" className="mt-3 p-0 text-base text-subtle">
            {tf('site.financement.la_societe_de_leasing_achete_le_materiel', 'La société de leasing achète le matériel et vous le loue ; vous pouvez le racheter en fin de contrat pour la valeur résiduelle. Adapté à l’équipement.')}
          </Tabs.Panel>
        </Tabs>
        <div className="mt-6 grid gap-6">
          <RangeField label={tf('site.financement.montant_du_projet_mad', 'Montant du projet (MAD)')} value={amount} onChange={own('montant', setAmount)} min={MONTANT_SIMULATEUR.min} max={MONTANT_SIMULATEUR.max} step={10_000} format={formatMad} />
          <RangeField label={tf('site.financement.apport_personnel_mad', 'Apport personnel (MAD)')} value={Math.max(0, safeDown)} onChange={own('apport', setDown)} min={0} max={Math.max(0, amount - 10_000)} step={5_000} format={formatMad} />
          <DureeField label={tf('site.financement.duree_annees', 'Durée (années)')} months={months} onChange={own('duree', setMonths)} max={MAX_MONTHS[kind]} />
          <RangeField
            label={tf('site.financement.taux_annuel', 'Taux annuel (%)')}
            value={rate}
            onChange={(v) => setRates((r) => ({ ...r, [kind]: v }))}
            min={2}
            max={14}
            step={0.05}
            format={(v) => `${pct.format(v)} %`}
            inputFormat={{ maximumFractionDigits: 2 }}
            hint={tf('site.financement.fourchette_indicative_v_v2', 'Fourchette indicative : {min} – {max} %', { min: pct.format(range.min), max: pct.format(range.max) })}
          />
          {kind === 'leasing' && (
            <RangeField label={tf('site.financement.valeur_residuelle_du_montant_finance', 'Valeur résiduelle (% du montant financé)')} value={residual} onChange={setResidual} min={0} max={30} step={1} format={(v) => `${v} %`} />
          )}
        </div>
      </section>

      <aside aria-live="polite" className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[1.75rem] bg-navy p-6 text-white shadow-card">
          <p className="text-base text-navy-soft">{kind === 'credit' ? tf('site.financement.mensualite_estimee', 'Mensualité estimée') : tf('site.financement.loyer_mensuel_estime', 'Loyer mensuel estimé')}</p>
          <p className="mt-1 font-display text-4xl font-bold" data-testid="monthly">{formatMad(result.monthlyPayment)}</p>
          <p className="mt-1 text-base text-navy-soft">{tf('site.financement.pendant', 'pendant') + ' '}{formatDuration(months)}, à {pct.format(rate)} %</p>
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-white/20 pt-4 text-sm">
            <div>
              <dt className="text-navy-soft">{tf('site.financement.montant_finance', 'Montant financé')}</dt>
              <dd className="font-semibold">{formatMad(result.financed)}</dd>
            </div>
            <div>
              <dt className="text-navy-soft">{tf('site.financement.cout_total_estime', 'Coût total estimé')}</dt>
              <dd className="font-semibold">{formatMad(result.totalCost)}</dd>
            </div>
            <div>
              <dt className="text-navy-soft">{tf('site.financement.total_rembourse', 'Total remboursé')}</dt>
              <dd className="font-semibold">{formatMad(result.totalPaid)}</dd>
            </div>
            {kind === 'leasing' && (
              <div>
                <dt className="text-navy-soft">{tf('site.financement.rachat_en_fin_de_contrat', 'Rachat en fin de contrat')}</dt>
                <dd className="font-semibold">{formatMad(result.residualValue)}</dd>
              </div>
            )}
          </dl>
          <Link href={requestHref} className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full bg-white font-semibold text-brand-ink hover:bg-brand-soft">
            {tf('site.financement.demander_ce_financement', 'Demander ce financement') + ' '}<ArrowRight size={18} aria-hidden />
          </Link>
          <p className="mt-2 text-center text-sm text-navy-soft">{tf('site.financement.gratuit_et_sans_engagement_un_conseiller_2', 'Gratuit et sans engagement : un conseiller Wisal étudie votre dossier.')}</p>
        </div>

        <GarderSimulation
          simulation={{ amountMad: Math.round(result.financed), months, mode: kind, monthlyMad: Math.round(result.monthlyPayment) }}
          objet={prefill.objet}
          retour={`/finance?${[reglagesQuery(reglages), 'depuis=simulateur'].filter(Boolean).join('&')}#simulateur`}
        />

        <Disclosure className="rounded-[var(--radius)] shadow-card bg-card">
          <Disclosure.Heading>
            <button slot="trigger" className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold text-ink">
              {tf('site.financement.resume_par_annee', 'Résumé par année')}<Disclosure.Indicator />
            </button>
          </Disclosure.Heading>
          <Disclosure.Content>
            <Disclosure.Body className="px-5 pb-4">
              <table className="w-full text-sm sm:text-base">
                <caption className="sr-only">{tf('site.financement.echeancier_resume_par_annee', 'Échéancier résumé par année')}</caption>
                <thead>
                  <tr className="text-left text-sm text-subtle">
                    <th scope="col" className="py-1 font-medium">{tf('site.financement.annee', 'Année')}</th>
                    <th scope="col" className="py-1 text-right font-medium">{tf('site.financement.interets', 'Intérêts')}</th>
                    <th scope="col" className="py-1 text-right font-medium">{tf('site.financement.capital', 'Capital')}</th>
                    <th scope="col" className="py-1 text-right font-medium">{tf('site.financement.restant_du', 'Restant dû')}</th>
                  </tr>
                </thead>
                <tbody>
                  {years.map((y) => (
                    <tr key={y.year} className="border-t border-line">
                      <td className="py-1.5">{y.year}</td>
                      <td className="py-1.5 text-right">{formatMad(y.interest)}</td>
                      <td className="py-1.5 text-right">{formatMad(y.principal)}</td>
                      <td className="py-1.5 text-right">{formatMad(y.remaining)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Disclosure.Body>
          </Disclosure.Content>
        </Disclosure>

        <p className="flex gap-2 px-1 text-sm text-subtle">
          <Info size={16} className="mt-px shrink-0" aria-hidden />
          {meta.disclaimer}
        </p>
      </aside>
    </div>
  );
}
