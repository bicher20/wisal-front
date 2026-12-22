import { WhatsappLogo } from '@phosphor-icons/react/dist/ssr';

/** Logo WhatsApp (icône Phosphor, dessinée localement : aucun script ni image de WhatsApp chargés). */
export function WhatsAppGlyph({ size = 26 }: { size?: number }) {
  return <WhatsappLogo size={size} weight="fill" aria-hidden />;
}
