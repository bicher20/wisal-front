'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { toast } from '@heroui/react';
import { LinkSimple, LinkedinLogo, ShareNetwork, WhatsappLogo } from '@phosphor-icons/react/dist/ssr';

/** Partage : WhatsApp (très utilisé au Maroc), LinkedIn, copie du lien, et partage natif du téléphone. */
export function ShareButtons({ url, title }: { url: string; title: string }) {
  const { t: tf } = useDictionary();
  const btn = 'inline-flex size-10 items-center justify-center rounded-full border border-line bg-card text-subtle transition-colors hover:text-ink';
  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-sm text-subtle">{tf('site.actualites.partager', 'Partager')}</span>
      <a className={btn} href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`} target="_blank" rel="noopener noreferrer" aria-label={tf('site.actualites.partager_sur_whatsapp', 'Partager sur WhatsApp')}>
        <WhatsappLogo size={20} />
      </a>
      <a className={btn} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" aria-label={tf('site.actualites.partager_sur_linkedin', 'Partager sur LinkedIn')}>
        <LinkedinLogo size={20} />
      </a>
      <button
        type="button"
        className={btn}
        data-stats="partage:copie"
        aria-label={tf('site.actualites.copier_le_lien', 'Copier le lien')}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            toast.success(tf('site.actualites.lien_copie', 'Lien copié'));
          } catch {
            toast.danger(tf('site.actualites.copie_impossible', 'Copie impossible'));
          }
        }}
      >
        <LinkSimple size={20} />
      </button>
      <button
        type="button"
        className={`${btn} sm:hidden`}
        data-stats="partage:natif"
        aria-label={tf('site.actualites.plus_d_options_de_partage', 'Plus d’options de partage')}
        onClick={() => {
          if (navigator.share) void navigator.share({ title, url }).catch(() => undefined);
        }}
      >
        <ShareNetwork size={20} />
      </button>
    </div>
  );
}
