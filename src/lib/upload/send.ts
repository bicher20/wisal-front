import { ct } from '../content/current';
import { ApiError } from '../api';
import { env } from '../env';
import { fetchWithSession } from '../session-refresh';

/** Sans aucun progrès ni réponse pendant ce temps, l'envoi est abandonné : sinon l'écran reste bloqué sur « Envoi en cours ». */
const STALLED = 120_000;

/** Un envoi avec progression (XMLHttpRequest : fetch ne donne pas l'avancement), rendu comme une réponse de fetch. */
function post(path: string, file: File, csrf: string | undefined, onProgress: (pct: number) => void): Promise<Response> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${env.NEXT_PUBLIC_API_URL}${path}`);
    xhr.withCredentials = true;
    if (csrf) xhr.setRequestHeader('X-CSRF-Token', csrf);
    xhr.setRequestHeader('Accept', 'application/json');
    let timer: ReturnType<typeof setTimeout>;
    const alive = () => {
      clearTimeout(timer);
      timer = setTimeout(() => xhr.abort(), STALLED);
    };
    xhr.upload.onprogress = (e) => {
      alive();
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => resolve(new Response(xhr.responseText, { status: xhr.status }));
    xhr.onerror = xhr.onabort = () => reject(new ApiError(0, 'NETWORK', ct('site.commun.connexion_perdue_envoi', 'Connexion perdue pendant l’envoi. Réessayez.')));
    xhr.onloadend = () => clearTimeout(timer);
    const form = new FormData();
    form.append('file', file);
    alive();
    xhr.send(form);
  });
}

/**
 * Envoi d'une pièce (champ « file ») : même session que les autres appels, donc jeton CSRF redemandé s'il a été remplacé
 * par un autre onglet et session renouvelée si elle vient d'expirer, puis un seul nouvel envoi.
 */
export async function uploadFile(path: string, file: File, onProgress: (pct: number) => void, tooLarge: string): Promise<{ id: string; filename: string }> {
  const res = await fetchWithSession('POST', (csrf) => post(path, file, csrf, onProgress));
  const body = (await res.json().catch(() => null)) as { code?: string; message?: string; id?: string; filename?: string } | null;
  if (res.ok && body?.id) return { id: body.id, filename: body.filename ?? file.name };
  throw new ApiError(res.status, body?.code ?? 'UPLOAD_FAILED', res.status === 413 ? tooLarge : (body?.message ?? ct('site.commun.envoi_fichier_impossible', 'Envoi impossible. Réessayez.')));
}
