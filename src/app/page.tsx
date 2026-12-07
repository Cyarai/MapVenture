'use client';

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { CITIES } from '@/data/cities';
import { haversine } from '@/lib/geo';
import { geocode, reverseGeocode } from '@/lib/geocode';
import { fetchCurrentWeather } from '@/lib/weather';
import SearchBar from '@/components/SearchBar';
import ResultCard from '@/components/ResultCard';
import ZoomControls from '@/components/ZoomControls';
import SnapFeed from '@/components/SnapFeed';
import TripReplay from '@/components/TripReplay';
import { CloseIcon, PanelToggleIcon, PinIcon } from '@/components/icons';
import { getDevicePosition, loadSnaps } from '@/lib/snaps';
import { fetchNearby } from '@/lib/places';
import { filterNearby, type Facet } from '@/lib/facets';
import type { MapViewHandle, PlaceFilter } from '@/components/MapView';
import type {
  City,
  NearbyPlaces,
  PlaceCategory,
  PlacesStatus,
  SearchResult,
  SelectedPlace,
  Snap,
} from '@/lib/types';

const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => <div className="map-placeholder">Loading map…</div>,
});

const CATEGORY_TITLES: Record<PlaceCategory, string> = {
  landmarks: 'Landmark',
  eat: 'Food & Drink',
  things: 'Activity',
};

function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round(km * 1000))} m away`;
  return `${km.toFixed(1)} km away`;
}

export default function Home() {
  const mapHandle = useRef<MapViewHandle | null>(null);
  const [pin, setPin] = useState<{ lng: number; lat: number } | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isSatellite, setIsSatellite] = useState(false);
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [places, setPlaces] = useState<NearbyPlaces | null>(null);
  const [placesStatus, setPlacesStatus] = useState<PlacesStatus>('idle');
  const [placeFilter, setPlaceFilter] = useState<PlaceFilter>('all');
  const [facets, setFacets] = useState<ReadonlySet<Facet>>(new Set());
  const [selectedPlace, setSelectedPlace] = useState<SelectedPlace | null>(null);
  const [bearing, setBearing] = useState(0);
  const [isLocating, setIsLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');
  const [hintDismissed, setHintDismissed] = useState(false);
  const requestId = useRef(0);
  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [replay, setReplay] = useState<{ index: number; playing: boolean } | null>(null);
  const panelBeforeReplay = useRef(true);

  // Replay walks through the snaps that have a location, oldest first.
  const replaySnaps = useMemo(
    () =>
      snaps
        .filter((s) => s.lat !== undefined && s.lng !== undefined)
        .sort((a, b) => a.timestamp - b.timestamp),
    [snaps]
  );

  const handleExitReplay = useCallback(() => {
    mapHandle.current?.highlightSnap(null);
    setReplay(null);
    setPanelOpen(panelBeforeReplay.current);
  }, []);

  const handleStartReplay = useCallback(() => {
    if (replaySnaps.length < 2) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    panelBeforeReplay.current = panelOpen;
    setPanelOpen(false);
    setSelectedPlace(null);
    setReplay({ index: 0, playing: !reduceMotion });
  }, [replaySnaps.length, panelOpen]);

  const handleReplayStep = useCallback((index: number) => {
    setReplay((prev) => (prev ? { ...prev, index } : prev));
  }, []);

  const handleReplayPlaying = useCallback((playing: boolean) => {
    setReplay((prev) => (prev ? { ...prev, playing } : prev));
  }, []);

  const handleReplayToggle = useCallback(() => {
    setReplay((prev) => {
      if (!prev) return prev;
      if (prev.playing) return { ...prev, playing: false };
      const atEnd = prev.index >= replaySnaps.length - 1;
      return { index: atEnd ? 0 : prev.index, playing: true };
    });
  }, [replaySnaps.length]);

  const replayIndex = replay ? replay.index : null;
  useEffect(() => {
    if (replayIndex === null || !mapReady) return;
    const snap = replaySnaps[replayIndex];
    if (!snap) {
      // The snap list changed under the replay (for example a deletion).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      handleExitReplay();
      return;
    }
    mapHandle.current?.flyTo(snap.lng as number, snap.lat as number, 15);
    mapHandle.current?.highlightSnap(snap.id);
  }, [replayIndex, mapReady, replaySnaps, handleExitReplay]);

  useEffect(() => {
    // Snaps live in localStorage, which only exists after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSnaps(loadSnaps());
  }, []);

  useEffect(() => {
    if (mapReady) mapHandle.current?.syncSnaps(snaps);
  }, [snaps, mapReady]);

  const utcOffset = result?.weather?.utcOffsetSeconds;
  const visiblePlaces = useMemo(
    () => filterNearby(places, facets, utcOffset),
    [places, facets, utcOffset]
  );

  const handleToggleFacet = useCallback((facet: Facet) => {
    setFacets((prev) => {
      const next = new Set(prev);
      if (next.has(facet)) next.delete(facet);
      else next.add(facet);
      return next;
    });
  }, []);
  const handleClearFacets = useCallback(() => setFacets(new Set()), []);

  useEffect(() => {
    if (mapReady) {
      mapHandle.current?.syncPlaces(
        visiblePlaces,
        placeFilter,
        selectedPlace?.place.id ?? null
      );
    }
  }, [visiblePlaces, placeFilter, selectedPlace, mapReady]);

  useEffect(() => {
    if (mapReady) mapHandle.current?.setPanelVisible(panelOpen);
  }, [panelOpen, mapReady]);

  const handleMapReady = useCallback((handle: MapViewHandle) => {
    mapHandle.current = handle;
    setMapReady(true);
  }, []);

  const handleLocate = useCallback((snap: Snap) => {
    if (snap.lat === undefined || snap.lng === undefined) return;
    mapHandle.current?.flyTo(snap.lng, snap.lat, 15);
  }, []);

  const handlePinDrop = useCallback(
    async (
      lng: number,
      lat: number,
      meta?: { label?: string; sub?: string; zoom?: number }
    ) => {
      setPin({ lng, lat });
      setSelectedPlace(null);
      setPlaceFilter('all');
      setLocationNotice('');
      setPanelOpen(true);
      mapHandle.current?.setPanelVisible(true);
      mapHandle.current?.setPin(lng, lat);

      const ranked = CITIES.map((city) => ({
        city,
        distance: haversine(lat, lng, city.lat, city.lng),
      })).sort((a, b) => a.distance - b.distance);

      const nearest = ranked[0];
      const isNearCity = nearest.distance <= 50;

      const baseResult: SearchResult = isNearCity
        ? {
            type: 'city',
            city: nearest.city,
            distance: nearest.distance,
            weather: null,
          }
        : {
            type: 'distant',
            nearest: ranked.slice(0, 3),
            placeLabel: meta?.label || 'Locating place…',
            placeSub: meta?.sub || `${lat.toFixed(3)}°, ${lng.toFixed(3)}°`,
            weather: null,
          };

      setResult(baseResult);
      mapHandle.current?.flyTo(
        lng,
        lat,
        meta?.zoom ?? (isNearCity ? 12 : meta?.label ? 12 : 11)
      );

      const current = ++requestId.current;
      const isCurrent = () => requestId.current === current;

      setPlaces(null);
      setPlacesStatus('loading');
      setIsWeatherLoading(true);

      const weatherTask = fetchCurrentWeather(lat, lng).then((weather) => {
        if (!isCurrent()) return;
        setResult((prev) => (prev ? { ...prev, weather } : null));
        setIsWeatherLoading(false);
      });

      const placesTask = fetchNearby(lat, lng).then((data) => {
        if (!isCurrent()) return;
        setPlaces(data);
        setPlacesStatus(data ? 'ready' : 'error');
      });

      const reverseTask =
        !isNearCity && !meta?.label
          ? reverseGeocode(lat, lng).then((rev) => {
              if (!isCurrent() || !rev) return;
              setResult((prev) =>
                prev && prev.type === 'distant'
                  ? {
                      ...prev,
                      placeLabel: rev.name,
                      placeSub:
                        rev.subtitle || `${lat.toFixed(3)}°, ${lng.toFixed(3)}°`,
                    }
                  : prev
              );
            })
          : Promise.resolve();

      await Promise.all([weatherTask, placesTask, reverseTask]);
    },
    []
  );

  const handleSearch = useCallback(
    async (query: string) => {
      const q = query.toLowerCase();
      const local = CITIES.find(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.country.toLowerCase().includes(q)
      );

      if (local) {
        await handlePinDrop(local.lng, local.lat, { zoom: 12 });
        return;
      }

      const geo = await geocode(query);
      if (geo) {
        await handlePinDrop(geo.lng, geo.lat, {
          label: geo.name,
          sub: geo.subtitle,
          zoom: 12,
        });
      } else {
        setResult({ type: 'not-found', label: `No results for "${query}"` });
        setPanelOpen(true);
      }
    },
    [handlePinDrop]
  );

  const handleSelectPlace = useCallback((selected: SelectedPlace) => {
    setSelectedPlace(selected);
    mapHandle.current?.flyTo(selected.place.lng, selected.place.lat, 15);
  }, []);

  const handleLocateMe = useCallback(async () => {
    if (isLocating) return;
    setIsLocating(true);
    setLocationNotice('');
    try {
      const pos = await getDevicePosition();
      if (!pos) {
        setLocationNotice(
          'Could not read your location. Allow location access or tap the map instead.'
        );
        return;
      }
      await handlePinDrop(pos.lng, pos.lat, { zoom: 14 });
    } finally {
      setIsLocating(false);
    }
  }, [handlePinDrop, isLocating]);

  const handleClear = useCallback(() => {
    requestId.current += 1;
    setPin(null);
    setResult(null);
    setPlaces(null);
    setPlacesStatus('idle');
    setSelectedPlace(null);
    setPlaceFilter('all');
    setFacets(new Set());
    setIsWeatherLoading(false);
    setLocationNotice('');
    mapHandle.current?.reset();
  }, []);

  const handleToggleStyle = useCallback(() => {
    setIsSatellite((prev) => {
      const next = !prev;
      mapHandle.current?.setMapStyle(next ? 'satellite' : 'map');
      return next;
    });
  }, []);

  const totalPlaces = visiblePlaces
    ? visiblePlaces.landmarks.length + visiblePlaces.eat.length + visiblePlaces.things.length
    : 0;

  return (
    <main className="stage" data-replaying={Boolean(replay)}>
      <MapView
        onPinDrop={(lng, lat) => handlePinDrop(lng, lat)}
        onMapReady={handleMapReady}
        onSnapClick={setViewingId}
        onPlaceSelect={handleSelectPlace}
        onBearingChange={setBearing}
        cities={CITIES}
      />

      {!panelOpen && (
        <button
          type="button"
          className="panel-restore"
          onClick={() => setPanelOpen(true)}
          aria-label="Show place guide panel"
        >
          <PanelToggleIcon />
          <span>Show guide</span>
        </button>
      )}

      {!pin && !hintDismissed && (
        <div
          className="map-hint"
          data-panel={panelOpen ? 'open' : 'closed'}
          role="status"
        >
          <span>Tap anywhere on the map to explore weather &amp; nearby places</span>
          <button
            type="button"
            className="map-hint-close"
            onClick={() => setHintDismissed(true)}
            aria-label="Dismiss map tip"
          >
            <CloseIcon />
          </button>
        </div>
      )}

      {totalPlaces > 0 && (
        <div
          className="map-filters"
          data-panel={panelOpen ? 'open' : 'closed'}
          role="group"
          aria-label="Filter map pins by category"
        >
          {(
            [
              { id: 'all', label: `All (${totalPlaces})` },
              {
                id: 'landmarks',
                label: `Landmarks (${visiblePlaces?.landmarks.length ?? 0})`,
              },
              { id: 'eat', label: `Eat (${visiblePlaces?.eat.length ?? 0})` },
              { id: 'things', label: `Do (${visiblePlaces?.things.length ?? 0})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              className="filter-pill"
              data-cat={f.id}
              aria-pressed={placeFilter === f.id}
              onClick={() => setPlaceFilter(f.id)}
            >
              {f.id !== 'all' && <span className={`dot-cat dot-${f.id}`} aria-hidden="true" />}
              {f.label}
            </button>
          ))}
        </div>
      )}

      {selectedPlace && (
        <div
          className="place-card"
          data-panel={panelOpen ? 'open' : 'closed'}
          role="region"
          aria-label={`Selected place: ${selectedPlace.place.name}`}
        >
          {selectedPlace.place.photoUrl && (
            <img
              className="place-card-img"
              src={selectedPlace.place.photoUrl}
              alt={selectedPlace.place.name}
            />
          )}
          <div className="place-card-body">
            <div className="place-card-top">
              <span className={`place-cat cat-${selectedPlace.category}`}>
                {CATEGORY_TITLES[selectedPlace.category]}
                {pin
                  ? ` · ${formatDistance(
                      haversine(
                        pin.lat,
                        pin.lng,
                        selectedPlace.place.lat,
                        selectedPlace.place.lng
                      )
                    )}`
                  : ''}
              </span>
              <button
                type="button"
                className="place-card-close"
                onClick={() => setSelectedPlace(null)}
                aria-label="Close place preview"
              >
                <CloseIcon />
              </button>
            </div>
            <h3>{selectedPlace.place.name}</h3>
            <p>{selectedPlace.place.description}</p>
            <div className="place-card-actions">
              <button
                type="button"
                className="pri place-card-btn"
                onClick={() =>
                  handlePinDrop(
                    selectedPlace.place.lng,
                    selectedPlace.place.lat,
                    {
                      label: selectedPlace.place.name,
                      sub: selectedPlace.place.description,
                      zoom: 14,
                    }
                  )
                }
              >
                <PinIcon />
                Explore around here
              </button>
            </div>
          </div>
        </div>
      )}

      {locationNotice && (
        <div className="map-toast" role="alert">
          <span>{locationNotice}</span>
          <button
            type="button"
            onClick={() => setLocationNotice('')}
            aria-label="Dismiss notice"
          >
            <CloseIcon />
          </button>
        </div>
      )}

      {replay && (
        <TripReplay
          snaps={replaySnaps}
          index={replay.index}
          playing={replay.playing}
          onStep={handleReplayStep}
          onPlayingChange={handleReplayPlaying}
          onTogglePlay={handleReplayToggle}
          onExit={handleExitReplay}
        />
      )}

      <ZoomControls
        mapHandle={mapHandle}
        onClear={handleClear}
        onLocateMe={handleLocateMe}
        isLocating={isLocating}
        hasPin={Boolean(pin)}
        isSatellite={isSatellite}
        onToggleStyle={handleToggleStyle}
        bearing={bearing}
      />

      <aside
        className="panel"
        data-expanded={expanded}
        data-collapsed={!panelOpen}
        aria-label="Place guide"
      >
        <button
          type="button"
          className="sheet-handle"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse panel' : 'Expand panel'}
        />

        <div className="panel-head">
          <div className="panel-head-row">
            <SearchBar
              onSearch={handleSearch}
              onSelectCity={(city) => handlePinDrop(city.lng, city.lat, { zoom: 12 })}
              cities={CITIES}
            />
            <button
              type="button"
              className="panel-collapse"
              onClick={() => setPanelOpen(false)}
              aria-label="Hide guide panel to view full map"
              title="Hide guide panel"
            >
              <PanelToggleIcon />
            </button>
          </div>
        </div>

        <div className="panel-body">
          {result ? (
            <ResultCard
              result={result}
              onCityClick={(city) => handlePinDrop(city.lng, city.lat, { zoom: 12 })}
              onPlaceSelect={handleSelectPlace}
              onReset={handleClear}
              selectedPlaceId={selectedPlace?.place.id ?? null}
              isWeatherLoading={isWeatherLoading}
              pin={pin}
              places={places}
              placesStatus={placesStatus}
              facets={facets}
              onToggleFacet={handleToggleFacet}
              onClearFacets={handleClearFacets}
            />
          ) : (
            <div className="welcome">
              <h2>Where to next?</h2>
              <p>
                Search any city or landmark, tap the map to drop a pin, or jump to a
                featured hub below.
              </p>
              <div className="chips">
                {CITIES.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handlePinDrop(c.lng, c.lat, { zoom: 12 })}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="fine">
            {pin
              ? `Pin at ${pin.lat.toFixed(2)}°, ${pin.lng.toFixed(2)}°. `
              : ''}
            Map and place data © OpenStreetMap contributors, OpenFreeMap, OpenMapTiles.
            Satellite © Esri. Photos and summaries from Wikipedia. Weather ©{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>
            .
          </p>
        </div>

        <SnapFeed
          snaps={snaps}
          onSnapsChange={setSnaps}
          viewing={snaps.find((s) => s.id === viewingId) ?? null}
          onView={(snap) => setViewingId(snap ? snap.id : null)}
          onLocate={handleLocate}
          canReplay={replaySnaps.length >= 2}
          onReplay={handleStartReplay}
          currentCity={result?.type === 'city' ? result.city : undefined}
          pin={pin}
        />
      </aside>
    </main>
  );
}
