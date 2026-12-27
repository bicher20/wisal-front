'use client';

import { useDictionary } from '@/lib/content/use-dictionary';
import { Button, ProgressBar, toast } from '@heroui/react';
import { ArrowLeft, ArrowRight, ImageSquare, Trash, UploadSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { EtiquetteImage } from '@/components/ui/etiquette-image';
import { estVraiePhoto, type Origine } from '@/lib/media/origine';
import { checkPhoto, PHOTO_MAX_COUNT, PHOTO_TYPES } from '@/lib/publish/form';

export type ServerPhoto = { id: string; small: string; large: string; /** Fixée par l'équipe : une image qui n'est pas une vraie photo n'est pas montrée sur le site. */ origine?: Origine };
type Pending = { key: string; name: string; preview: string; state: 'queued' | 'uploading' | 'error'; error?: string };

/** Délai par photo : sans réponse, l'envoi est interrompu (sinon la photo remise serait là deux fois) et le formulaire libéré. */
const PHOTO_TIMEOUT = 120_000;
/** Après une interruption, l'API peut encore finir d'enregistrer la photo : la liste est relue une seconde fois. */
const SECOND_READ = 5_000;
class TooLong extends Error {}
function withinDelay(sending: Promise<void>, stop: AbortController, message: string): Promise<void> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new TooLong(message));
      stop.abort();
    }, PHOTO_TIMEOUT);
  });
  sending.catch(() => undefined);
  return Promise.race([sending, late]).finally(() => clearTimeout(timer));
}

/**
 * Photos de l'annonce : glisser-déposer ou choix de fichiers, envoi une par une (progression et erreur par photo),
 * réorganisation (glisser sur ordinateur, flèches au clavier et sur mobile), suppression. La première est la photo principale.
 */
export function PhotoManager({
  listingId,
  photos,
  onChanged,
  error,
  endpoint,
  status,
  onBusy,
}: {
  listingId: string;
  photos: ServerPhoto[];
  onChanged: () => Promise<unknown>;
  error?: string | undefined;
  /** Adresse de l'objet côté API (défaut : annonce Immo) ; mêmes routes photos, photos/order et photos/:id. */
  endpoint?: string;
  /** Statut actuel de l'annonce : une photo ajoutée à une annonce en ligne peut la renvoyer en vérification. */
  status?: string;
  /** Vrai pendant l'envoi : le formulaire attend avant de continuer. Prévenu à la fin même si cet écran est quitté. */
  onBusy?: (busy: boolean) => void;
}) {
  const { t: tf } = useDictionary();
  const base = endpoint ?? `/api/immo/my-listings/${listingId}`;
  const [pending, setPending] = useState<Pending[]>([]);
  const [order, setOrder] = useState<ServerPhoto[]>(photos);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  /** Lots en cours : un second peut être choisi avant la fin du premier. */
  const batches = useRef(0);
  const track = (n: 1 | -1) => {
    batches.current += n;
    setBusy(batches.current > 0);
    onBusy?.(batches.current > 0);
  };

  useEffect(() => setOrder(photos), [photos]);
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const set = previews.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);
  const drop = (key: string) =>
    setPending((p) =>
      p.filter((x) => {
        if (x.key !== key) return true;
        URL.revokeObjectURL(x.preview);
        previews.current.delete(x.preview);
        return false;
      }),
    );

  const done = order.length;
  /** Vraies photos : seules montrées sur le site, donc seules comptées ici ; la première d'entre elles est la photo principale. */
  const vraies = order.filter(estVraiePhoto).length;
  const premiere = order.findIndex(estVraiePhoto);
  const total = pending.length;
  const sent = pending.filter((p) => p.state !== 'queued' && p.state !== 'uploading').length;

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list);
    const room = PHOTO_MAX_COUNT - order.length;
    if (room <= 0) return void toast.warning(tf('site.commun.photo_max_count_photos_maximum_par', '{PHOTO_MAX_COUNT} photos maximum par annonce.', { PHOTO_MAX_COUNT }));
    const accepted: File[] = [];
    for (const f of files.slice(0, room)) {
      const err = checkPhoto(f);
      if (err) toast.danger(err);
      else accepted.push(f);
    }
    if (files.length > room) toast.warning(tf('site.commun.seules_room_photo_s_de_plus_peuvent_etre', 'Seules {room} photo(s) de plus peuvent être ajoutées.', { room }));
    if (!accepted.length) return;
    const items: Pending[] = accepted.map((f, i) => ({ key: `${Date.now()}-${i}-${f.name}`, name: f.name, preview: URL.createObjectURL(f), state: 'queued' }));
    items.forEach((it) => previews.current.add(it.preview));
    setPending((p) => [...p, ...items]);
    track(1);
    let toReview = false;
    for (const [i, f] of accepted.entries()) {
      const key = items[i]!.key;
      setPending((p) => p.map((x) => (x.key === key ? { ...x, state: 'uploading' } : x)));
      try {
        const form = new FormData();
        form.append('photos', f);
        const stop = new AbortController();
        const sending = clientFetch<{ status?: string } | null>(`${base}/photos`, { form, signal: stop.signal }).then(async (r) => {
          if (stop.signal.aborted) return;
          if (status === 'published' && r?.status === 'pending_review') toReview = true;
          await onChanged();
          drop(key);
        });
        await withinDelay(sending, stop, tf('site.commun.envoi_trop_long', 'L’envoi prend trop de temps : vérifiez votre réseau, puis ajoutez de nouveau cette photo.'));
      } catch (e) {
        // Reçue par l'API juste avant l'interruption : la personne la voit avant de recommencer
        if (e instanceof TooLong) {
          const reread = () => void onChanged().catch(() => undefined);
          reread();
          setTimeout(reread, SECOND_READ);
        }
        setPending((p) => p.map((x) => (x.key === key ? { ...x, state: 'error', error: e instanceof ApiError || e instanceof TooLong ? e.message : tf('site.commun.envoi_impossible', 'Envoi impossible.') } : x)));
      }
    }
    track(-1);
    if (toReview) toast.warning(tf('site.commun.photo_annonce_en_verification', 'Photo ajoutée : l’équipe Wisal vérifie l’annonce avant de la remettre en ligne.'));
  }

  async function saveOrder(next: ServerPhoto[]) {
    const previous = order;
    setOrder(next);
    try {
      await clientFetch(`${base}/photos/order`, { body: { ids: next.map((p) => p.id) } });
      await onChanged();
    } catch (e) {
      setOrder(previous);
      toast.danger(e instanceof ApiError ? e.message : tf('site.commun.ordre_non_enregistre', 'Ordre non enregistré.'));
    }
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it!);
    void saveOrder(next);
  };

  async function remove(id: string) {
    try {
      await clientFetch(`${base}/photos/${id}`, { method: 'DELETE' });
      await onChanged();
    } catch (e) {
      toast.danger(e instanceof ApiError ? e.message : tf('site.commun.suppression_impossible', 'Suppression impossible.'));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setDragOver(true);
          }
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          if (!e.dataTransfer.files.length) return;
          e.preventDefault();
          setDragOver(false);
          void addFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center gap-3 rounded-[var(--radius)] border-2 border-dashed p-8 text-center transition-colors ${dragOver ? 'border-brand bg-brand-soft' : error && !busy ? 'border-danger/60 bg-card' : 'border-line-strong bg-card'}`}
      >
        <UploadSimple size={32} className="text-brand" aria-hidden />
        <p className="font-semibold text-ink">{tf('site.commun.glissez_vos_photos_ici', 'Glissez vos photos ici')}</p>
        <p className="text-sm text-subtle">{tf('site.commun.jpeg_png_webp_ou_avif_10_mo_maximum_par', 'JPEG, PNG, WebP ou AVIF · 10 Mo maximum par photo ·') + ' '}{PHOTO_MAX_COUNT}{' ' + tf('site.commun.photos_maximum', 'photos maximum')}</p>
        <Button variant="outline" onPress={() => input.current?.click()} isDisabled={done >= PHOTO_MAX_COUNT}>
          <ImageSquare size={18} aria-hidden />{' ' + tf('site.commun.choisir_des_photos', 'Choisir des photos')}</Button>
        <input
          ref={input}
          type="file"
          accept={PHOTO_TYPES.join(',')}
          multiple
          className="sr-only"
          aria-label={tf('site.commun.choisir_des_photos', 'Choisir des photos')}
          onChange={(e) => {
            if (e.target.files) void addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
      {error && !done && !busy && (
        <p data-erreur className="flex items-center gap-2 text-sm text-danger" role="alert">
          <WarningCircle size={16} aria-hidden /> {error}
        </p>
      )}

      {busy && total > 0 && (
        <ProgressBar aria-label={tf('site.commun.envoi_des_photos', 'Envoi des photos')} value={total ? (sent / total) * 100 : 0} className="w-full">
          <div className="flex justify-between text-sm text-subtle">
            <span>{tf('site.commun.envoi_des_photos_2', 'Envoi des photos…')}</span>
            <span>
              {sent} / {total}
            </span>
          </div>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      )}

      {(order.length > 0 || pending.length > 0) && (
        <>
          <p className="text-sm text-subtle">
            {vraies}{' '}{vraies > 1 ? tf('site.commun.photo_pluriel', 'photos') : tf('site.commun.photo', 'photo')}{' ' + tf('site.commun.la_premiere_est_la_photo_principale', '· la première est la photo principale. Glissez une photo ou utilisez les flèches pour changer l’ordre.')}</p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label={tf('site.commun.photos_de_l_annonce', 'Photos de l’annonce')}>
            {order.map((p, i) => (
              <li
                key={p.id}
                draggable
                onDragStart={(e) => {
                  setDragIndex(i);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  if (dragIndex !== null) e.preventDefault();
                }}
                onDrop={(e) => {
                  if (dragIndex === null) return;
                  e.preventDefault();
                  move(dragIndex, i);
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`group relative overflow-hidden rounded-xl border bg-page ${dragIndex === i ? 'opacity-50' : ''} ${i === premiere ? 'border-brand' : 'border-line'}`}
              >
                <div className="relative aspect-[4/3]">
                  <Image src={p.small} alt={tf('site.commun.photo_v', 'Photo {numero}', { numero: i + 1 })} fill sizes="(min-width: 1024px) 220px, 45vw" className="object-cover" />
                  <EtiquetteImage origine={p.origine} />
                </div>
                {i === premiere && <span className="absolute left-2 top-2 rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">{tf('site.commun.photo_principale', 'Photo principale')}</span>}
                <div className="flex items-center justify-between gap-1 border-t border-line bg-card p-1">
                  <div className="flex">
                    <button type="button" aria-label={tf('site.commun.deplacer_la_photo_v_vers_la_gauche', 'Déplacer la photo {numero} vers la gauche', { numero: i + 1 })} disabled={i === 0} onClick={() => move(i, i - 1)} className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-page disabled:opacity-30">
                      <ArrowLeft size={16} />
                    </button>
                    <button type="button" aria-label={tf('site.commun.deplacer_la_photo_v_vers_la_droite', 'Déplacer la photo {numero} vers la droite', { numero: i + 1 })} disabled={i === order.length - 1} onClick={() => move(i, i + 1)} className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-page disabled:opacity-30">
                      <ArrowRight size={16} />
                    </button>
                  </div>
                  <button type="button" aria-label={tf('site.commun.supprimer_la_photo_v', 'Supprimer la photo {numero}', { numero: i + 1 })} onClick={() => void remove(p.id)} className="flex size-9 items-center justify-center rounded-lg text-danger hover:bg-danger/10">
                    <Trash size={16} />
                  </button>
                </div>
              </li>
            ))}
            {pending.map((p) => (
              <li key={p.key} className="relative overflow-hidden rounded-xl border border-line bg-page">
                <div className="relative aspect-[4/3]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local (blob:) avant envoi */}
                  <img src={p.preview} alt="" className={`h-full w-full object-cover ${p.state === 'error' ? 'opacity-40' : 'opacity-60'}`} />
                  {p.state !== 'error' && <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-ink">{p.state === 'uploading' ? tf('site.commun.envoi', 'Envoi…') : tf('site.commun.en_attente', 'En attente')}</span>}
                </div>
                {p.state === 'error' && (
                  <div className="flex items-start justify-between gap-1 border-t border-line bg-card p-2 text-xs text-danger">
                    <span>{p.error}</span>
                    <button type="button" aria-label={tf('site.commun.retirer_name', 'Retirer {name}', { name: p.name })} onClick={() => drop(p.key)} className="shrink-0 font-semibold underline">
                      {tf('site.commun.retirer', 'Retirer')}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
