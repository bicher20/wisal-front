'use client';

import { Button, Collection, ComboBox, EmptyState, Input, Label, ListBox, Select, Spinner, TextField } from '@heroui/react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CheckCircle, MapPin, PencilSimple } from '@phosphor-icons/react/dist/ssr';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { env } from '@/lib/env';
import { cityCenter } from '@/lib/geo/cities';
import { useCities } from '@/lib/content/use-dictionary';
import { newSessionToken, placeDetails, reverseGeocode, searchAddresses } from '@/lib/geo/client';
import { initialLocation, locationReducer } from '@/lib/geo/location-state';
import { createAddressSearch, MIN_QUERY_LENGTH, type SearchUpdate } from '@/lib/geo/search-controller';
import { useProviderConfig } from '@/lib/maps/provider';
import type { AddressSuggestion, ConfirmedLocation, GeoLang, LatLng } from '@/lib/geo/types';
import { PinMap } from './pin-map';

type Neighborhood = { id: string; name: string };

export type LocationPickerProps = {
  /** Position déjà confirmée (édition d'une annonce). */
  value?: ConfirmedLocation | null;
  /** Appelé UNIQUEMENT quand l'utilisateur confirme la position. */
  onConfirm: (location: ConfirmedLocation) => void;
  /** Appelé quand une position confirmée est remise en cause (le formulaire doit la considérer comme absente). */
  onUnconfirm?: () => void;
  /** Repère placé mais pas encore confirmé (le formulaire doit bloquer l'étape). */
  onPendingChange?: (pending: boolean) => void;
  defaultCity?: string | null;
  /**
   * Ville et quartier gérés par le formulaire parent (formulaire de dépôt) : le composant n'affiche alors
   * que l'adresse, la carte et la confirmation. Absents = le composant affiche ses propres champs.
   */
  controlled?: { city: string | null; district: string };
  /**
   * Chemin de l'API des quartiers (ex. « /api/geo/neighborhoods »), quand les contours PostGIS existeront.
   * Absent = saisie libre du quartier.
   */
  neighborhoodsEndpoint?: string;
  lang?: GeoLang;
};

const NUDGE_DEG = 0.0001; // ≈ 11 m
const MOROCCO_CENTER: LatLng = { lat: 31.8, lng: -7.1 };

/**
 * Choix de la position d'un bien : ville → quartier → adresse (autocomplétion) → repère ajustable → confirmation.
 * Les coordonnées ne quittent ce composant qu'après « Confirmer la position ». Le placement manuel sur la carte
 * reste toujours possible, même quand la recherche d'adresse ne trouve rien ou est indisponible.
 * Une adresse Google ne fournit qu'une position PROPOSÉE : c'est l'épingle confirmée qui est enregistrée.
 */
export function LocationPicker({ value, onConfirm, onUnconfirm, onPendingChange, defaultCity, controlled, neighborhoodsEndpoint, lang = 'fr' }: LocationPickerProps) {
  // Villes : liste unique modifiable dans l'admin ; une ville sans centre connu centre la carte sur le Maroc
  const cities = useCities();
  const [s, dispatch] = useReducer(locationReducer, initialLocation(value, controlled?.city ?? defaultCity));
  const [search, setSearch] = useState<SearchUpdate>({ state: 'idle' });
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[] | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const wasConfirmed = useRef(Boolean(value));
  const geocoder = useProviderConfig().data?.geocoder;
  const center = cityCenter(s.city) ?? MOROCCO_CENTER;
  const zoom = cityCenter(s.city) ? 13 : 5;

  // Ville et quartier pilotés par le formulaire parent
  useEffect(() => {
    if (!controlled) return;
    if ((controlled.city || null) !== s.city) dispatch({ type: 'city', city: controlled.city || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlled?.city]);
  useEffect(() => {
    if (controlled && controlled.district !== s.district) dispatch({ type: 'district', district: controlled.district });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlled?.district]);

  // Prévenir le formulaire quand la position est confirmée, ou quand une confirmation est annulée
  useEffect(() => {
    if (s.confirmed) {
      if (!wasConfirmed.current || s.confirmed !== value) onConfirm(s.confirmed);
      wasConfirmed.current = true;
    } else if (wasConfirmed.current) {
      wasConfirmed.current = false;
      onUnconfirm?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.confirmed]);

  const pending = !!s.pin && !s.confirmed;
  useEffect(() => {
    onPendingChange?.(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  // Autocomplétion d'adresse (session Google : frappes + choix final facturés ensemble)
  const ctx = useRef({ city: s.city, pin: s.pin, session: '' });
  useEffect(() => {
    ctx.current.city = s.city;
    ctx.current.pin = s.pin;
  }, [s.city, s.pin]);
  // Créé au premier caractère tapé (gestionnaire d'événement) : aucune lecture de ref pendant le rendu
  const searcher = useRef<ReturnType<typeof createAddressSearch> | null>(null);
  const query = (text: string) => {
    searcher.current ??= createAddressSearch({
      fetcher: (q, signal) => {
        if (!ctx.current.session) ctx.current.session = newSessionToken();
        return searchAddresses(q, { city: ctx.current.city, lang, near: ctx.current.pin, sessionToken: ctx.current.session, signal });
      },
      onUpdate: setSearch,
    });
    searcher.current.query(text);
  };
  useEffect(() => () => searcher.current?.cancel(), []);
  const results: AddressSuggestion[] = search.state === 'done' && search.response.status === 'ok' ? search.response.items : [];
  const attribution = search.state === 'done' && search.response.status === 'ok' ? search.response.attribution : undefined;

  // Quartiers (API PostGIS quand disponible)
  useEffect(() => {
    if (controlled || !neighborhoodsEndpoint || !s.city) return;
    const ctrl = new AbortController();
    const url = new URL(neighborhoodsEndpoint, env.NEXT_PUBLIC_API_URL);
    url.searchParams.set('city', s.city);
    fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? (r.json() as Promise<{ items: Neighborhood[] }>) : { items: [] }))
      .then((b) => setNeighborhoods(b.items.length ? b.items : null))
      .catch(() => setNeighborhoods(null));
    return () => ctrl.abort();
  }, [controlled, neighborhoodsEndpoint, s.city]);

  /** Choix d'une suggestion : Photon donne la position ; Google exige le détail du lieu (fin de session). */
  const choose = async (r: AddressSuggestion) => {
    setSuggestion(null);
    setNotice(null);
    if (r.proposedLocation) {
      dispatch({ type: 'pickResult', label: r.label, district: null, pin: r.proposedLocation, placeId: r.placeId });
      return;
    }
    if (!r.placeId) return;
    setDetailsLoading(true);
    const session = ctx.current.session;
    ctx.current.session = '';
    try {
      const d = await placeDetails(r.placeId, { lang, sessionToken: session || undefined });
      if (d.status === 'ok') {
        dispatch({ type: 'pickResult', label: d.data.label || r.label, district: d.data.components.district, pin: d.data.proposedLocation, placeId: d.data.placeId });
      } else {
        dispatch({ type: 'addressText', address: r.label });
        setNotice('Position de cette adresse indisponible : placez le repère sur la carte.');
      }
    } finally {
      setDetailsLoading(false);
    }
  };

  // Recherche inverse après un placement manuel : simple suggestion, jamais appliquée d'office
  const reverseCtrl = useRef<AbortController | null>(null);
  const onPinChange = useCallback(
    (p: LatLng) => {
      dispatch({ type: 'movePin', pin: p });
      reverseCtrl.current?.abort();
      const ctrl = new AbortController();
      reverseCtrl.current = ctrl;
      setSuggestion(null);
      if (geocoder === 'none') return;
      reverseGeocode(p, { lang, signal: ctrl.signal })
        .then((r) => {
          if (!ctrl.signal.aborted && r.status === 'ok' && r.items[0]) setSuggestion(r.items[0].label);
        })
        .catch(() => undefined);
    },
    [lang, geocoder],
  );

  const nudge = (dLat: number, dLng: number) => {
    const base = s.pin ?? center;
    onPinChange({ lat: base.lat + dLat, lng: base.lng + dLng });
  };

  if (s.confirmed) {
    return (
      <div className="flex flex-col gap-3 rounded-[var(--radius)] border border-line bg-card p-4" role="status" data-location-confirmed="true">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <CheckCircle size={20} weight="fill" className="text-ok" aria-hidden /> Position confirmée
        </p>
        <p className="text-sm text-subtle">
          {[s.confirmed.address, s.confirmed.district, s.confirmed.city].filter(Boolean).join(' · ')}
          <span className="block text-xs text-subtle-2">
            {s.confirmed.method === 'manual' ? 'Repère placé à la main' : 'Adresse trouvée par la recherche, repère vérifié'} — {s.confirmed.lat.toFixed(5)}, {s.confirmed.lng.toFixed(5)}
          </span>
        </p>
        <Button variant="outline" size="sm" className="self-start" onPress={() => dispatch({ type: 'edit' })}>
          <PencilSimple size={16} aria-hidden /> Modifier la position
        </Button>
      </div>
    );
  }

  const unavailable = search.state === 'done' && search.response.status !== 'ok' ? search.response.message : null;

  return (
    <div className="flex flex-col gap-4">
      {!controlled && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Select value={s.city ?? null} onChange={(v) => dispatch({ type: 'city', city: v ? String(v) : null })} isRequired placeholder="Choisir la ville" className="w-full">
            <Label>Ville</Label>
            <Select.Trigger className="h-11">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {cities.map((c) => (
                  <ListBox.Item key={c} id={c} textValue={c}>
                    {c}
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>

          {neighborhoods ? (
            <Select value={s.district || null} onChange={(v) => dispatch({ type: 'district', district: v ? String(v) : '' })} isDisabled={!s.city} placeholder="Choisir le quartier" className="w-full">
              <Label>Quartier</Label>
              <Select.Trigger className="h-11">
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {neighborhoods.map((n) => (
                    <ListBox.Item key={n.id} id={n.name} textValue={n.name}>
                      {n.name}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          ) : (
            <TextField value={s.district} onChange={(v) => dispatch({ type: 'district', district: v })} isDisabled={!s.city} maxLength={80} className="w-full">
              <Label>Quartier</Label>
              <Input placeholder="Ex. : Maârif, Agdal, Guéliz…" className="h-11" />
            </TextField>
          )}
        </div>
      )}

      <ComboBox
        allowsCustomValue
        allowsEmptyCollection
        menuTrigger="input"
        isDisabled={!s.city}
        inputValue={s.address}
        onInputChange={(text) => {
          dispatch({ type: 'addressText', address: text });
          query(text);
        }}
        onSelectionChange={(key) => {
          const r = results.find((x) => x.id === key);
          if (r) void choose(r);
        }}
        className="relative w-full"
      >
        <Label>Rechercher l’adresse du bien</Label>
        <ComboBox.InputGroup>
          <Input placeholder={s.city ? `Rue, numéro, immeuble… à ${s.city}` : 'Choisissez d’abord la ville'} className="h-11" />
          <ComboBox.Trigger aria-label="Afficher les adresses trouvées" />
        </ComboBox.InputGroup>
        {(search.state === 'loading' || detailsLoading) && <Spinner size="sm" aria-label="Recherche en cours" className="absolute end-11 top-9" />}
        <ComboBox.Popover>
          <ListBox renderEmptyState={() => <EmptyState>{search.state === 'loading' ? 'Recherche…' : 'Aucune adresse trouvée : placez le repère sur la carte.'}</EmptyState>}>
            <Collection items={results}>
              {(r) => (
                <ListBox.Item id={r.id} textValue={r.label}>
                  <span className="flex items-start gap-2">
                    <MapPin size={16} className="mt-0.5 shrink-0 text-subtle-2" aria-hidden />
                    <span className="text-sm">
                      <span className="text-ink">{r.mainText || r.label}</span>
                      {r.secondaryText && <span className="block text-xs text-subtle">{r.secondaryText}</span>}
                    </span>
                  </span>
                </ListBox.Item>
              )}
            </Collection>
          </ListBox>
        </ComboBox.Popover>
      </ComboBox>
      <p className="-mt-2 text-xs text-subtle-2" aria-live="polite">
        {notice ?? unavailable ?? `Tapez au moins ${MIN_QUERY_LENGTH} caractères, ou cliquez directement sur la carte pour placer le repère.`}
        {attribution && <span className="ms-1">Résultats : {attribution === 'Google' ? 'Google' : attribution}.</span>}
      </p>

      {s.city && (
        <div className="flex flex-col gap-2">
          <div className="relative h-72 overflow-hidden rounded-[var(--radius)] border border-line sm:h-80" data-testid="pin-map">
            <PinMap center={center} zoom={zoom} pin={s.pin} onPinChange={onPinChange} label={`Carte de ${s.city} : cliquez pour placer le repère du bien`} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-subtle">
              {s.pin ? 'Vérifiez le repère et faites-le glisser sur l’entrée du bâtiment si besoin.' : 'Cliquez sur la carte pour placer le repère.'}
            </p>
            <div className="flex items-center gap-1" role="group" aria-label="Ajuster le repère (environ 10 m)">
              <Button isIconOnly size="sm" variant="ghost" aria-label="Déplacer vers le nord" onPress={() => nudge(NUDGE_DEG, 0)}><ArrowUp size={16} /></Button>
              <Button isIconOnly size="sm" variant="ghost" aria-label="Déplacer vers le sud" onPress={() => nudge(-NUDGE_DEG, 0)}><ArrowDown size={16} /></Button>
              <Button isIconOnly size="sm" variant="ghost" aria-label="Déplacer vers l’ouest" onPress={() => nudge(0, -NUDGE_DEG)}><ArrowLeft size={16} /></Button>
              <Button isIconOnly size="sm" variant="ghost" aria-label="Déplacer vers l’est" onPress={() => nudge(0, NUDGE_DEG)}><ArrowRight size={16} /></Button>
            </div>
          </div>
          {suggestion && !s.address && (
            <p className="text-sm text-subtle">
              Adresse la plus proche : <span className="text-ink">{suggestion}</span>{' '}
              <button type="button" className="font-semibold text-brand-ink hover:underline" onClick={() => dispatch({ type: 'suggestAddress', address: suggestion })}>
                Utiliser
              </button>
            </p>
          )}
        </div>
      )}

      {s.error && <p role="alert" className="text-sm font-medium text-danger">{s.error}</p>}
      <Button onPress={() => dispatch({ type: 'confirm' })} isDisabled={!s.city || !s.pin} className="h-11 self-start bg-brand font-semibold text-white">
        Confirmer la position
      </Button>
    </div>
  );
}
