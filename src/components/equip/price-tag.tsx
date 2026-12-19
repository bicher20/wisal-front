import { dict } from '@/lib/content/dictionary';
import { equipPrice } from '@/lib/equip/labels';
import type { PriceMode } from '@/lib/equip/types';

const nf = new Intl.NumberFormat('fr-FR');

/** Prix Equip : « À partir de » en petit libellé (police du texte), montant en police de titre ; « Sur devis » en couleur de marque. */
export async function PriceTag({ priceMode, price, size = 'md' }: { priceMode: PriceMode; price: number | null; size?: 'md' | 'lg' }) {
  const { t: tf } = await dict();
  const big = size === 'lg' ? 'text-3xl' : 'text-lg';
  if (priceMode === 'quote' || price === null) return <p className={`font-display font-bold text-brand-ink ${size === 'lg' ? 'text-3xl' : 'text-base'}`}>{equipPrice(priceMode, price)}</p>;
  return (
    <p className="flex flex-col leading-tight">
      {priceMode === 'from' && <span className="font-sans text-xs font-medium text-subtle">{tf('site.equipement.a_partir_de', 'À partir de')}</span>}
      <span className={`font-display font-bold text-ink ${big}`}>{nf.format(price)}{' ' + tf('site.equipement.mad', 'MAD')}</span>
    </p>
  );
}
