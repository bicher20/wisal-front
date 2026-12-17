import localFont from 'next/font/local';

/**
 * IBM Plex Sans Arabic (licence SIL OFL, fichiers auto-hébergés) : sans empattement, cohérente avec Figtree.
 * Chargée uniquement sur les pages en arabe.
 */
export const arabicFont = localFont({
  src: [
    { path: './fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-arabic',
});
