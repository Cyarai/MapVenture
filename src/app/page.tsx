'use client';

import { useState, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { CITIES } from '@/data/cities';
import { haversine } from '@/lib/geo';
import { geocode } from '@/lib/geocode';
import { fetchCurrentWeather } from '@/lib/weather';
import SearchBar from '@/components/SearchBar';
import ResultCard from '@/components/ResultCard';
import ZoomControls from '@/components/ZoomControls';
import SnapFeed from '@/components/SnapFeed';
import type { MapViewHandle } from '@/components/MapView';
import type { SearchResult } from '@/lib/types';

const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => <div className="map-placeholder">Loading interactive map…</div>,
});

export default function Home() {
  const mapHandle = useRef<MapViewHandle | null>(null);
  const [pin, setPin] = useState<{ lng: number; lat: number } | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isSatellite, setIsSatellite] = useState(false);
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);

  const handleMapReady = useCallback((handle: MapViewHandle) => {
    mapHandle.current = handle;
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

    /* Fetch real-time weather in background without blocking UI */
    setIsWeatherLoading(true);
    try {
      const weather = await fetchCurrentWeather(lat, lng);
      setResult((prev) => (prev ? { ...prev, weather } : null));
    } finally {
      setIsWeatherLoading(false);
    }
  }, []);

  const handleSearch = useCallback(
    async (query: string) => {
      /* 1. Try local match first */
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

      /* 2. Geocode any place on Earth via Nominatim */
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
    setPin(null);
    setResult(null);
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
    <div className="wrap">
      <header className="app-header">
        <div>
          <div className="brand-group">
            <span className="brand-icon" aria-hidden="true">🌍</span>
            <h1>Map<span className="accent">venture</span></h1>
          </div>
          <p className="sub">
            Search any destination or drop a pin to explore live weather, top landmarks, and famous local food.
          </p>
        </div>
      </header>

      <SearchBar
        onSearch={handleSearch}
        onSelect={handlePinDrop}
        cities={CITIES}
      />

      <div className="card">
        <MapView
          onPinDrop={handlePinDrop}
          onMapReady={handleMapReady}
          cities={CITIES}
        />
        <div className="map-bottom-bar">
          <p className="hint">
            {pin
              ? `📍 Pin active at ${pin.lat.toFixed(2)}°, ${pin.lng.toFixed(2)}°`
              : '💡 Click anywhere on the map to drop a pin or select a destination.'}
          </p>
          <ZoomControls
            mapHandle={mapHandle}
            onClear={handleClear}
            isSatellite={isSatellite}
            onToggleStyle={handleToggleStyle}
          />
        </div>
      </div>

      {result && (
        <ResultCard
          result={result}
          onCityClick={(city) => handlePinDrop(city.lng, city.lat)}
          isWeatherLoading={isWeatherLoading}
        />
      )}

      <SnapFeed
        currentCity={result?.type === 'city' ? result.city : undefined}
      />

      <footer className="note">
        Map tiles © CARTO / OpenStreetMap contributors. Satellite imagery © Esri. Live weather © Open-Meteo.
      </footer>
    </div>
  );
}
