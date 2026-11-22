'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import type { City } from '@/lib/types';

/* ── Public imperative handle ── */
export interface MapViewHandle {
  flyTo(lng: number, lat: number, zoom?: number): void;
  setPin(lng: number, lat: number): void;
  clearPin(): void;
  reset(): void;
  zoomIn(): void;
  zoomOut(): void;
  setMapStyle(style: 'map' | 'satellite'): void;
}

interface Props {
  onPinDrop: (lng: number, lat: number) => void;
  onMapReady: (handle: MapViewHandle) => void;
  cities: City[];
}

const INITIAL_CENTER: [number, number] = [20, 20];
const INITIAL_ZOOM = 1.8;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ── Tile styles ── */
function makeStyle(tiles: string[], attribution: string): maplibregl.StyleSpecification {
  return {
    version: 8,
    sources: {
      basemap: {
        type: 'raster',
        tiles,
        tileSize: 256,
        attribution,
      },
    },
    layers: [{ id: 'basemap', type: 'raster', source: 'basemap' }],
  };
}

const STYLES = {
  map: makeStyle(
    ['https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png'],
    '&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  ),
  satellite: makeStyle(
    ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
    'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
  ),
};

/* ── Component ── */
export default function MapView({ onPinDrop, onMapReady, cities }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const pinRef = useRef<maplibregl.Marker | null>(null);
  const onPinDropRef = useRef(onPinDrop);
  onPinDropRef.current = onPinDrop;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLES.map,
      center: INITIAL_CENTER,
      zoom: INITIAL_ZOOM,
      maxZoom: 18,
      attributionControl: { compact: false },
    });

    mapRef.current = map;

    /* City markers */
    cities.forEach((city) => {
      const el = document.createElement('div');
      el.className = 'city-marker';
      el.title = `${city.name}, ${city.country}`;

      const label = document.createElement('span');
      label.className = 'city-label';
      label.textContent = city.name;
      el.appendChild(label);

      new maplibregl.Marker({ element: el })
        .setLngLat([city.lng, city.lat])
        .addTo(map);

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onPinDropRef.current(city.lng, city.lat);
      });
    });

    /* Click to drop pin */
    map.on('click', (e) => {
      onPinDropRef.current(e.lngLat.lng, e.lngLat.lat);
    });

    /* Expose imperative handle */
    const handle: MapViewHandle = {
      flyTo(lng, lat, zoom = 12) {
        const duration = prefersReducedMotion() ? 0 : 1500;
        map.flyTo({ center: [lng, lat], zoom, duration, essential: true });
      },

      setPin(lng, lat) {
        if (pinRef.current) pinRef.current.remove();
        const el = document.createElement('div');
        el.className = 'map-pin';
        pinRef.current = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([lng, lat])
          .addTo(map);
      },

      clearPin() {
        if (pinRef.current) {
          pinRef.current.remove();
          pinRef.current = null;
        }
      },

      reset() {
        handle.clearPin();
        const duration = prefersReducedMotion() ? 0 : 1200;
        map.flyTo({ center: INITIAL_CENTER, zoom: INITIAL_ZOOM, duration, essential: true });
      },

      zoomIn() {
        map.zoomIn({ duration: prefersReducedMotion() ? 0 : 400 });
      },

      zoomOut() {
        map.zoomOut({ duration: prefersReducedMotion() ? 0 : 400 });
      },

      setMapStyle(style: 'map' | 'satellite') {
        map.setStyle(STYLES[style]);
      },
    };

    onMapReady(handle);

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={containerRef} className="map-container" />;
}

