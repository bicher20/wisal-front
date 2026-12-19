'use client';

import { Button, ProgressBar, toast } from '@heroui/react';
import { ArrowLeft, ArrowRight, ImageSquare, Trash, UploadSimple, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { ApiError, clientFetch } from '@/lib/api';
import { checkPhoto, PHOTO_MAX_COUNT, PHOTO_TYPES } from '@/lib/publish/form';

export type ServerPhoto = { id: string; small: string; large: string };
type Pending = { key: string; name: string; preview: string; state: 'queued' | 'uploading' | 'error'; error?: string };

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
}: {
  listingId: string;
  photos: ServerPhoto[];
  onChanged: () => Promise<unknown>;
  error?: string | undefined;
  /** Adresse de l'objet côté API (défaut : annonce Immo) ; mêmes routes photos, photos/order et photos/:id. */
  endpoint?: string;
}) {
  const base = endpoint ?? `/api/immo/my-listings/${listingId}`;
  const [pending, setPending] = useState<Pending[]>([]);
  const [order, setOrder] = useState<ServerPhoto[]>(photos);
  const [dragOver, setDragOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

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
  const total = pending.length;
  const sent = pending.filter((p) => p.state !== 'queued' && p.state !== 'uploading').length;

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list);
    const room = PHOTO_MAX_COUNT - order.length;
    if (room <= 0) return void toast.warning(`${PHOTO_MAX_COUNT} photos maximum par annonce.`);
    const accepted: File[] = [];
    for (const f of files.slice(0, room)) {
      const err = checkPhoto(f);
      if (err) toast.danger(err);
      else accepted.push(f);
    }
    if (files.length > room) toast.warning(`Seules ${room} photo(s) de plus peuvent être ajoutées.`);
    if (!accepted.length) return;
    const items: Pending[] = accepted.map((f, i) => ({ key: `${Date.now()}-${i}-${f.name}`, name: f.name, preview: URL.createObjectURL(f), state: 'queued' }));
    items.forEach((it) => previews.current.add(it.preview));
    setPending((p) => [...p, ...items]);
    setBusy(true);
    for (const [i, f] of accepted.entries()) {
      const key = items[i]!.key;
      setPending((p) => p.map((x) => (x.key === key ? { ...x, state: 'uploading' } : x)));
      try {
        const form = new FormData();
        form.append('photos', f);
        await clientFetch(`${base}/photos`, { form });
        await onChanged();
        drop(key);
      } catch (e) {
        setPending((p) => p.map((x) => (x.key === key ? { ...x, state: 'error', error: e instanceof ApiError ? e.message : 'Envoi impossible.' } : x)));
      }
    }
    setBusy(false);
  }

  async function saveOrder(next: ServerPhoto[]) {
    const previous = order;
    setOrder(next);
    try {
      await clientFetch(`${base}/photos/order`, { body: { ids: next.map((p) => p.id) } });
      await onChanged();
    } catch (e) {
      setOrder(previous);
      toast.danger(e instanceof ApiError ? e.message : 'Ordre non enregistré.');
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
      toast.danger(e instanceof ApiError ? e.message : 'Suppression impossible.');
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
        className={`flex flex-col items-center justify-center gap-3 rounded-[var(--radius)] border-2 border-dashed p-8 text-center transition-colors ${dragOver ? 'border-brand bg-brand-soft' : error ? 'border-danger/60 bg-card' : 'border-line-strong bg-card'}`}
      >
        <UploadSimple size={32} className="text-brand" aria-hidden />
        <p className="font-semibold text-ink">Glissez vos photos ici</p>
        <p className="text-sm text-subtle">JPEG, PNG, WebP ou AVIF · 10 Mo maximum par photo · {PHOTO_MAX_COUNT} photos maximum</p>
        <Button variant="outline" onPress={() => input.current?.click()} isDisabled={done >= PHOTO_MAX_COUNT}>
          <ImageSquare size={18} aria-hidden /> Choisir des photos
        </Button>
        <input
          ref={input}
          type="file"
          accept={PHOTO_TYPES.join(',')}
          multiple
          className="sr-only"
          aria-label="Choisir des photos"
          onChange={(e) => {
            if (e.target.files) void addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
      {error && !done && (
        <p className="flex items-center gap-2 text-sm text-danger" role="alert">
          <WarningCircle size={16} aria-hidden /> {error}
        </p>
      )}

      {busy && total > 0 && (
        <ProgressBar aria-label="Envoi des photos" value={total ? (sent / total) * 100 : 0} className="w-full">
          <div className="flex justify-between text-sm text-subtle">
            <span>Envoi des photos…</span>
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
            {done} photo{done > 1 ? 's' : ''} · la première est la photo principale. Glissez une photo ou utilisez les flèches pour changer l’ordre.
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Photos de l’annonce">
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
                className={`group relative overflow-hidden rounded-xl border bg-page ${dragIndex === i ? 'opacity-50' : ''} ${i === 0 ? 'border-brand' : 'border-line'}`}
              >
                <div className="relative aspect-[4/3]">
                  <Image src={p.small} alt={`Photo ${i + 1}`} fill sizes="(min-width: 1024px) 220px, 45vw" className="object-cover" />
                </div>
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">Photo principale</span>}
                <div className="flex items-center justify-between gap-1 border-t border-line bg-card p-1">
                  <div className="flex">
                    <button type="button" aria-label={`Déplacer la photo ${i + 1} vers la gauche`} disabled={i === 0} onClick={() => move(i, i - 1)} className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-page disabled:opacity-30">
                      <ArrowLeft size={16} />
                    </button>
                    <button type="button" aria-label={`Déplacer la photo ${i + 1} vers la droite`} disabled={i === order.length - 1} onClick={() => move(i, i + 1)} className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-page disabled:opacity-30">
                      <ArrowRight size={16} />
                    </button>
                  </div>
                  <button type="button" aria-label={`Supprimer la photo ${i + 1}`} onClick={() => void remove(p.id)} className="flex size-9 items-center justify-center rounded-lg text-danger hover:bg-danger/10">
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
                  {p.state !== 'error' && <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-ink">{p.state === 'uploading' ? 'Envoi…' : 'En attente'}</span>}
                </div>
                {p.state === 'error' && (
                  <div className="flex items-start justify-between gap-1 border-t border-line bg-card p-2 text-xs text-danger">
                    <span>{p.error}</span>
                    <button type="button" aria-label={`Retirer ${p.name}`} onClick={() => drop(p.key)} className="shrink-0 font-semibold underline">
                      Retirer
                    </button>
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
