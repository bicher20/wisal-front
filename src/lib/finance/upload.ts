'use client';

import { ct } from '@/lib/content/current';
import { uploadFile } from '../upload/send';

/** Envoi d'une pièce avec progression. */
export function uploadFinanceDocument(requestId: string, file: File, onProgress: (pct: number) => void) {
  return uploadFile(`/api/finance/requests/${requestId}/documents`, file, onProgress, ct('site.financement.fichier_trop_volumineux_25_mo_maximum', 'Fichier trop volumineux (25 Mo maximum).'));
}

export const ACCEPTED_TYPES = '.pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,application/pdf,image/jpeg,image/png,image/webp';
export const MAX_BYTES = 25 * 1024 * 1024;
export function checkFile(f: File): string | null {
  if (f.size > MAX_BYTES) return ct('site.financement.fichier_trop_volumineux_25_mo_maximum', 'Fichier trop volumineux (25 Mo maximum).');
  if (!/\.(pdf|jpe?g|png|webp|docx|xlsx)$/i.test(f.name)) return ct('site.financement.format_non_accepte_pdf_image_jpg_png', 'Format non accepté : PDF, image (JPG, PNG, WebP), Word ou Excel.');
  return null;
}
