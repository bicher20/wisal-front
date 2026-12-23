'use client';

import { ct } from '@/lib/content/current';
import { uploadFile } from '../upload/send';

export const LAB_MAX_BYTES = 50 * 1024 * 1024;
export const LAB_ACCEPT = '.stl,.ply,.pdf,.jpg,.jpeg,.png,.webp,model/stl,application/pdf,image/jpeg,image/png,image/webp';

/** Contrôle avant envoi (le serveur revérifie le contenu réel du fichier). */
export function checkLabFile(f: File): string | null {
  if (f.size > LAB_MAX_BYTES) return ct('site.labo.name_depasse_50_mo', '« {name} » dépasse 50 Mo.', { name: f.name });
  if (!/\.(stl|ply|pdf|jpe?g|png|webp)$/i.test(f.name)) return ct('site.labo.name_format_non_accepte_stl_ply_pdf_jpg', '« {name} » : format non accepté (STL, PLY, PDF, JPG, PNG, WebP).', { name: f.name });
  return null;
}

/** Envoi d'une pièce jointe avec progression. */
export function uploadLabFile(orderId: string, file: File, onProgress: (pct: number) => void) {
  return uploadFile(`/api/lab/orders/${orderId}/files`, file, onProgress, ct('site.labo.fichier_trop_volumineux_50_mo_maximum', 'Fichier trop volumineux (50 Mo maximum).'));
}
