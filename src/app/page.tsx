'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { CITIES } from '@/data/cities';
import { haversine } from '@/lib/geo';
import { geocode } from '@/lib/geocode';
import { fetchCurrentWeather } from '@/lib/weather';
import SearchBar from '@/components/SearchBar';
import ResultCard from '@/components/ResultCard';
import ZoomControls from '@/components/ZoomControls';
import SnapFeed from '@/components/SnapFeed';
import { loadSnaps } from '@/lib/snaps';
import { fetchNearby } from '@/lib/places';
import type { MapViewHandle } from '@/components/MapView';
import type { NearbyPlaces, PlacesStatus, SearchResult, Snap } from '@/lib/types';

const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => <div className="map-placeholder">Loading map…</div>,
});

export default function Home() {
  const mapHandle = useRef<MapViewHandle | null>(null);
  const [pin, setPin] = useState<{ lng: number; lat: number } | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isSatellite, setIsSatellite] = useState(false);
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [places, setPlaces] = useState<NearbyPlaces | null>(null);
  const [placesStatus, setPlacesStatus] = useState<PlacesStatus>('idle');
  const requestId = useRef(0);
  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    setSnaps(loadSnaps());
  }, []);

  useEffect(() => {
    if (mapReady) mapHandle.current?.syncSnaps(snaps);
  }, [snaps, mapReady]);

  const handleMapReady = useCallback((handle: MapViewHandle) => {
    mapHandle.current = handle;
    setMapReady(true);
  }, []);

  const handleLocate = useCallback((snap: Snap) => {
    if (snap.lat === undefined || snap.lng === undefined) return;
    mapHandle.current?.flyTo(snap.lng, snap.lat, 15);
  }, []);

  const handlePinDrop = useCallback(async (lng: number, lat: number) => {
    setPin({ lng, lat });
    mapHandle.current?.setPin(lng, lat);

    const ranked = CITIES.map((city) => ({
      city,
      distance: haversine(lat, lng, city.lat, city.lng),
    })).sort((a, b) => a.distance - b.distance);

    const nearest = ranked[0];
    const isNear = nearest.distance <= 600;

    const baseResult: SearchResult = isNear
      ? {
          type: 'city',
          city: nearest.city,
          distance: nearest.distance,
          weather: null,
        }
      : {
          type: 'distant',
          nearest: ranked.slice(0, 3),
          weather: null,
        };

    setResult(baseResult);
    if (isNear) {
      mapHandle.current?.flyTo(lng, lat, 12);
    } else {
      mapHandle.current?.flyTo(lng, lat, 5);
    }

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

    await Promise.all([weatherTask, placesTask]);
  }, []);

  const handleSearch = useCallback(
    async (query: string) => {
      const q = query.toLowerCase();
      const local = CITIES.find(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.country.toLowerCase().includes(q)
      );

      if (local) {
        handlePinDrop(local.lng, local.lat);
        return;
      }

      const geo = await geocode(query);
      if (geo) {
        handlePinDrop(geo.lng, geo.lat);
      } else {
        setResult({ type: 'not-found', label: `No results for "${query}"` });
      }
    },
    [handlePinDrop]
  );

  const handleClear = useCallback(() => {
    requestId.current += 1;
    setPin(null);
    setResult(null);
    setPlaces(null);
    setPlacesStatus('idle');
    setIsWeatherLoading(false);
    mapHandle.current?.reset();
  }, []);

  const handleToggleStyle = useCallback(() => {
    setIsSatellite((prev) => {
      const next = !prev;
      mapHandle.current?.setMapStyle(next ? 'satellite' : 'map');
      return next;
    });
  }, []);

  return (
    <main className="stage">
      <MapView
        onPinDrop={handlePinDrop}
        onMapReady={handleMapReady}
        onSnapClick={setViewingId}
        cities={CITIES}
      />

      <ZoomControls
        mapHandle={mapHandle}
        onClear={handleClear}
        isSatellite={isSatellite}
        onToggleStyle={handleToggleStyle}
      />

      <aside className="panel" data-expanded={expanded} aria-label="Place guide">
        <button
          className="sheet-handle"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse panel' : 'Expand panel'}
        />

        <div className="panel-head">
          <SearchBar onSearch={handleSearch} cities={CITIES} />
        </div>

        <div className="panel-body">
          {result ? (
            <ResultCard
              result={result}
              onCityClick={(city) => handlePinDrop(city.lng, city.lat)}
              isWeatherLoading={isWeatherLoading}
              pin={pin}
              places={places}
              placesStatus={placesStatus}
            />
          ) : (
            <div className="welcome">
              <h2>Where to?</h2>
              <p>Search a place, or tap the map to drop a pin.</p>
              <div className="chips">
                {CITIES.map((c) => (
                  <button key={c.name} onClick={() => handlePinDrop(c.lng, c.lat)}>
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
            Map and place data © OpenStreetMap contributors, CARTO. Satellite © Esri. Photos and summaries from Wikipedia. Weather ©{' '}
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
          currentCity={result?.type === 'city' ? result.city : undefined}
          pin={pin}
        />
      </aside>
    </main>
  );
}
