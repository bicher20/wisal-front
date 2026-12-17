'use client';

import { ApiError } from '../api';
import { env } from '../env';

let token: string | undefined;
async function csrfToken(): Promise<string> {
  if (token) return token;
  const r = await fetch(`${env.NEXT_PUBLIC_API_URL}/api/auth/csrf`, { credentials: 'include' });
  token = ((await r.json()) as { csrfToken: string }).csrfToken;
  return token;
}

export const LAB_MAX_BYTES = 50 * 1024 * 1024;
export const LAB_ACCEPT = '.stl,.ply,.pdf,.jpg,.jpeg,.png,.webp,model/stl,application/pdf,image/jpeg,image/png,image/webp';

/** Contrôle avant envoi (le serveur revérifie le contenu réel du fichier). */
export function checkLabFile(f: File): string | null {
  if (f.size > LAB_MAX_BYTES) return `« ${f.name} » dépasse 50 Mo.`;
  if (!/\.(stl|ply|pdf|jpe?g|png|webp)$/i.test(f.name)) return `« ${f.name} » : format non accepté (STL, PLY, PDF, JPG, PNG, WebP).`;
  return null;
}

/** Envoi d'une pièce jointe avec progression (XMLHttpRequest pour l'avancement). */
export async function uploadLabFile(orderId: string, file: File, onProgress: (pct: number) => void): Promise<{ id: string; filename: string }> {
  const csrf = await csrfToken();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${env.NEXT_PUBLIC_API_URL}/api/lab/orders/${orderId}/files`);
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
      else reject(new ApiError(xhr.status, body?.code ?? 'UPLOAD_FAILED', xhr.status === 413 ? 'Fichier trop volumineux (50 Mo maximum).' : (body?.message ?? 'Envoi impossible. Réessayez.')));
    };
    xhr.onerror = () => reject(new ApiError(0, 'NETWORK', 'Connexion perdue pendant l’envoi. Réessayez.'));
    const fd = new FormData();
    fd.append('file', file);
    xhr.send(fd);
  });
}
