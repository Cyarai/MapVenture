'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import type { City, Snap } from '@/lib/types';

export interface MapViewHandle {
  flyTo(lng: number, lat: number, zoom?: number): void;
  setPin(lng: number, lat: number): void;
  clearPin(): void;
  reset(): void;
  zoomIn(): void;
  zoomOut(): void;
  setMapStyle(style: 'map' | 'satellite'): void;
  syncSnaps(snaps: Snap[]): void;
}

interface Props {
  onPinDrop: (lng: number, lat: number) => void;
  onMapReady: (handle: MapViewHandle) => void;
  onSnapClick: (id: string) => void;
  cities: City[];
}

interface SnapEntry {
  marker: maplibregl.Marker;
  caption: HTMLElement | null;
  snap: Snap;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const CAPTION_MIN_ZOOM = 12;
const CAPTION_MAX_WIDTH = 150;
const SNAP_SIZE = 48;

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

const INITIAL_CENTER: [number, number] = [20, 20];
const INITIAL_ZOOM = 1.8;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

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

export default function MapView({ onPinDrop, onMapReady, onSnapClick, cities }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const pinRef = useRef<maplibregl.Marker | null>(null);
  const onPinDropRef = useRef(onPinDrop);
  onPinDropRef.current = onPinDrop;
  const onSnapClickRef = useRef(onSnapClick);
  onSnapClickRef.current = onSnapClick;
  const snapMarkersRef = useRef<Map<string, SnapEntry>>(new Map());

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

    let layoutFrame = 0;
    const layoutCaptions = () => {
      layoutFrame = 0;
      const entries = Array.from(snapMarkersRef.current.values()).sort(
        (a, b) => b.snap.timestamp - a.snap.timestamp
      );
      const zoomedIn = map.getZoom() >= CAPTION_MIN_ZOOM;
      const points = entries.map((entry) =>
        map.project([entry.snap.lng as number, entry.snap.lat as number])
      );
      const circles: Box[] = points.map((pt) => ({
        x: pt.x - SNAP_SIZE / 2,
        y: pt.y - SNAP_SIZE / 2,
        w: SNAP_SIZE,
        h: SNAP_SIZE,
      }));
      const placed: Box[] = [];

      entries.forEach((entry, i) => {
        if (!entry.caption) return;
        let visible = false;
        if (zoomedIn) {
          const width = Math.min(
            CAPTION_MAX_WIDTH,
            entry.snap.caption.length * 6.8 + 18
          );
          const box: Box = {
            x: points[i].x + SNAP_SIZE / 2 + 8,
            y: points[i].y - 12,
            w: width,
            h: 24,
          };
          const clear =
            !placed.some((other) => overlaps(box, other)) &&
            !circles.some((circle, j) => j !== i && overlaps(box, circle));
          if (clear) {
            placed.push(box);
            visible = true;
          }
        }
        entry.caption.dataset.hidden = visible ? 'false' : 'true';
      });
    };
    const scheduleLayout = () => {
      if (!layoutFrame) layoutFrame = requestAnimationFrame(layoutCaptions);
    };
    map.on('zoom', scheduleLayout);
    map.on('resize', scheduleLayout);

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

    map.on('click', (e) => {
      onPinDropRef.current(e.lngLat.lng, e.lngLat.lat);
    });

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

      syncSnaps(snaps) {
        const entries = snapMarkersRef.current;
        const located = snaps.filter(
          (item) => item.lat !== undefined && item.lng !== undefined
        );
        const ids = new Set(located.map((item) => item.id));

        entries.forEach((entry, id) => {
          if (!ids.has(id)) {
            entry.marker.remove();
            entries.delete(id);
          }
        });

        located.forEach((snap) => {
          if (entries.has(snap.id)) return;

          const wrap = document.createElement('div');
          wrap.className = 'snap-pin';

          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'snap-marker';
          button.setAttribute(
            'aria-label',
            snap.caption
              ? `Photo snap: ${snap.placeName}. ${snap.caption}`
              : `Photo snap: ${snap.placeName}`
          );
          const img = document.createElement('img');
          img.src = snap.dataUrl;
          img.alt = '';
          button.appendChild(img);
          button.addEventListener('click', (e) => {
            e.stopPropagation();
            onSnapClickRef.current(snap.id);
          });
          wrap.appendChild(button);

          let caption: HTMLElement | null = null;
          if (snap.caption) {
            caption = document.createElement('span');
            caption.className = 'snap-caption';
            caption.dataset.hidden = 'true';
            caption.textContent = snap.caption;
            caption.setAttribute('aria-hidden', 'true');
            wrap.appendChild(caption);
          }

          const marker = new maplibregl.Marker({ element: wrap })
            .setLngLat([snap.lng as number, snap.lat as number])
            .addTo(map);
          entries.set(snap.id, { marker, caption, snap });
        });

        scheduleLayout();
      },
    };

    onMapReady(handle);

    return () => {
      if (layoutFrame) cancelAnimationFrame(layoutFrame);
      snapMarkersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, [cities, onMapReady]);

  return <div ref={containerRef} className="map-container" />;
}
