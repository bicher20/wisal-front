'use client';

import { ct } from '@/lib/content/current';
import { ApiError } from '../api';
import { env } from '../env';

let token: string | undefined;
async function csrfToken(): Promise<string> {
  if (token) return token;
  const r = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/auth/csrf`, { credentials: 'include' });
  token = ((await r.json()) as { csrfToken: string }).csrfToken;
  return token;
}

/**
 * Envoi d'une pièce avec progression (XMLHttpRequest : fetch ne donne pas l'avancement de l'envoi).
 * Les cookies de session sont envoyés, le jeton CSRF est ajouté.
 */
export async function uploadFinanceDocument(requestId: string, file: File, onProgress: (pct: number) => void): Promise<{ id: string; filename: string }> {
  const csrf = await csrfToken();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${env.NEXT_PUBLIC_API_URL}/api/finance/requests/${requestId}/documents`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-CSRF-Token', csrf);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let body: { code?: string; message?: string; id?: string; filename?: string } | null = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.id) resolve({ id: body.id, filename: body.filename ?? file.name });
      else reject(new ApiError(xhr.status, body?.code ?? 'UPLOAD_FAILED', xhr.status === 413 ? ct('site.financement.fichier_trop_volumineux_25_mo_maximum', 'Fichier trop volumineux (25 Mo maximum).') : body?.message ?? ct('site.commun.envoi_fichier_impossible', 'Envoi impossible. Réessayez.')));
    };
    xhr.onerror = () => reject(new ApiError(0, 'NETWORK', ct('site.commun.connexion_perdue_envoi', 'Connexion perdue pendant l’envoi. Réessayez.')));
    const fd = new FormData();
    fd.append('file', file);
    xhr.send(fd);
  });
}

export const ACCEPTED_TYPES = '.pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,application/pdf,image/jpeg,image/png,image/webp';
export const MAX_BYTES = 25 * 1024 * 1024;
export function checkFile(f: File): string | null {
  if (f.size > MAX_BYTES) return ct('site.financement.fichier_trop_volumineux_25_mo_maximum', 'Fichier trop volumineux (25 Mo maximum).');
  if (!/\.(pdf|jpe?g|png|webp|docx|xlsx)$/i.test(f.name)) return ct('site.financement.format_non_accepte_pdf_image_jpg_png', 'Format non accepté : PDF, image (JPG, PNG, WebP), Word ou Excel.');
  return null;
}
