'use client';

import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import type {
  City,
  NearbyPlaces,
  Place,
  PlaceCategory,
  SelectedPlace,
  Snap,
} from '@/lib/types';

export type PlaceFilter = 'all' | PlaceCategory;

export interface MapViewHandle {
  flyTo(lng: number, lat: number, zoom?: number): void;
  setPin(lng: number, lat: number): void;
  clearPin(): void;
  reset(): void;
  zoomIn(): void;
  zoomOut(): void;
  resetNorth(): void;
  setMapStyle(style: 'map' | 'satellite'): void;
  syncSnaps(snaps: Snap[]): void;
  highlightSnap(id: string | null): void;
  syncPlaces(
    places: NearbyPlaces | null,
    filter: PlaceFilter,
    selectedId: string | null
  ): void;
  setPanelVisible(visible: boolean): void;
}

interface Props {
  onPinDrop: (lng: number, lat: number) => void;
  onMapReady: (handle: MapViewHandle) => void;
  onSnapClick: (id: string) => void;
  onPlaceSelect: (selected: SelectedPlace) => void;
  onBearingChange?: (bearing: number) => void;
  cities: City[];
}

interface SnapEntry {
  marker: maplibregl.Marker;
  caption: HTMLElement | null;
  snap: Snap;
}

interface PlaceEntry {
  marker: maplibregl.Marker;
  button: HTMLButtonElement;
  category: PlaceCategory;
  place: Place;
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

// Satellite tiles are only served at high detail up to this zoom in many
// areas. Beyond it MapLibre enlarges the last real tile instead of requesting
// tiles that come back as "Map Data Not Yet Available".
const SATELLITE_MAX_TILE_ZOOM = 17;

function makeSatelliteStyle(): maplibregl.StyleSpecification {
  return {
    version: 8,
    sources: {
      basemap: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: SATELLITE_MAX_TILE_ZOOM,
        attribution:
          'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
      },
    },
    layers: [{ id: 'basemap', type: 'raster', source: 'basemap' }],
  };
}

// OpenFreeMap serves OpenStreetMap vector tiles with no API key. Its style
// carries the required attribution, which MapLibre displays automatically.
const STYLES: Record<'map' | 'satellite', string | maplibregl.StyleSpecification> = {
  map: 'https://tiles.openfreemap.org/styles/liberty',
  satellite: makeSatelliteStyle(),
};

const CATEGORY_BADGE: Record<PlaceCategory, string> = {
  landmarks: '★',
  eat: '☕',
  things: '✿',
};

const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  landmarks: 'Landmark',
  eat: 'Food & Drink',
  things: 'Activity',
};

function getCameraPadding(panelVisible: boolean): maplibregl.PaddingOptions {
  if (typeof window === 'undefined') {
    return { top: 24, right: 24, bottom: 24, left: 24 };
  }
  if (window.innerWidth <= 720) {
    return {
      top: 64,
      right: 64,
      bottom: panelVisible ? Math.round(window.innerHeight * 0.44) : 24,
      left: 16,
    };
  }
  return {
    top: 32,
    right: 76,
    bottom: 32,
    left: panelVisible ? 428 : 32,
  };
}

export default function MapView({
  onPinDrop,
  onMapReady,
  onSnapClick,
  onPlaceSelect,
  onBearingChange,
  cities,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const pinRef = useRef<maplibregl.Marker | null>(null);
  const panelVisibleRef = useRef(true);
  const onPinDropRef = useRef(onPinDrop);
  const onSnapClickRef = useRef(onSnapClick);
  const onPlaceSelectRef = useRef(onPlaceSelect);
  const onBearingChangeRef = useRef(onBearingChange);
  // Keep the latest callbacks available to map event handlers.
  useEffect(() => {
    onPinDropRef.current = onPinDrop;
    onSnapClickRef.current = onSnapClick;
    onPlaceSelectRef.current = onPlaceSelect;
    onBearingChangeRef.current = onBearingChange;
  });
  const snapMarkersRef = useRef<Map<string, SnapEntry>>(new Map());
  const placeMarkersRef = useRef<Map<string, PlaceEntry>>(new Map());

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLES.map,
      center: INITIAL_CENTER,
      zoom: INITIAL_ZOOM,
      maxZoom: 18,
      attributionControl: { compact: true },
    });

    map.addControl(
      new maplibregl.ScaleControl({ maxWidth: 100, unit: 'metric' }),
      'bottom-right'
    );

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
    map.on('style.load', scheduleLayout);
    map.on('rotate', () => {
      onBearingChangeRef.current?.(map.getBearing());
    });

    cities.forEach((city) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'city-marker';
      btn.setAttribute('aria-label', `Explore ${city.name}, ${city.country}`);
      btn.title = `${city.name}, ${city.country}`;

      const dot = document.createElement('span');
      dot.className = 'city-dot';
      dot.setAttribute('aria-hidden', 'true');
      btn.appendChild(dot);

      const label = document.createElement('span');
      label.className = 'city-label';
      label.textContent = city.name;
      btn.appendChild(label);

      new maplibregl.Marker({ element: btn })
        .setLngLat([city.lng, city.lat])
        .addTo(map);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onPinDropRef.current(city.lng, city.lat);
      });
    });

    map.on('click', (e) => {
      onPinDropRef.current(e.lngLat.lng, e.lngLat.lat);
    });

    const handle: MapViewHandle = {
      flyTo(lng, lat, zoom = 12) {
        const duration = prefersReducedMotion() ? 0 : 1200;
        map.flyTo({
          center: [lng, lat],
          zoom,
          duration,
          padding: getCameraPadding(panelVisibleRef.current),
          essential: true,
        });
      },

      setPin(lng, lat) {
        if (pinRef.current) pinRef.current.remove();
        const el = document.createElement('div');
        el.className = 'map-pin';
        el.setAttribute('aria-hidden', 'true');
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
        handle.syncPlaces(null, 'all', null);
        const duration = prefersReducedMotion() ? 0 : 1100;
        map.flyTo({
          center: INITIAL_CENTER,
          zoom: INITIAL_ZOOM,
          bearing: 0,
          pitch: 0,
          padding: { top: 0, right: 0, bottom: 0, left: 0 },
          duration,
          essential: true,
        });
      },

      zoomIn() {
        map.zoomIn({ duration: prefersReducedMotion() ? 0 : 350 });
      },

      zoomOut() {
        map.zoomOut({ duration: prefersReducedMotion() ? 0 : 350 });
      },

      resetNorth() {
        map.easeTo({
          bearing: 0,
          pitch: 0,
          duration: prefersReducedMotion() ? 0 : 400,
        });
      },

      setMapStyle(style: 'map' | 'satellite') {
        map.setStyle(STYLES[style]);
      },

      setPanelVisible(visible: boolean) {
        panelVisibleRef.current = visible;
      },

      syncPlaces(places, filter, selectedId) {
        const current = placeMarkersRef.current;
        const desired: Array<{ category: PlaceCategory; place: Place }> = [];

        if (places) {
          const groups: Array<[PlaceCategory, Place[]]> = [
            ['landmarks', places.landmarks],
            ['eat', places.eat],
            ['things', places.things],
          ];
          for (const [category, items] of groups) {
            if (filter !== 'all' && filter !== category) continue;
            for (const place of items) {
              desired.push({ category, place });
            }
          }
        }

        const desiredIds = new Set(desired.map((d) => `${d.category}:${d.place.id}`));

        current.forEach((entry, key) => {
          if (!desiredIds.has(key)) {
            entry.marker.remove();
            current.delete(key);
          }
        });

        desired.forEach(({ category, place }) => {
          const key = `${category}:${place.id}`;
          const isSelected = selectedId === place.id;
          const existing = current.get(key);
          if (existing) {
            existing.button.dataset.selected = isSelected ? 'true' : 'false';
            existing.button.style.zIndex = isSelected ? '3' : '1';
            return;
          }

          const button = document.createElement('button');
          button.type = 'button';
          button.className = `poi-marker poi-${category}`;
          button.dataset.selected = isSelected ? 'true' : 'false';
          button.setAttribute(
            'aria-label',
            `${CATEGORY_LABEL[category]}: ${place.name}`
          );
          button.title = `${place.name} (${CATEGORY_LABEL[category]})`;

          const glyph = document.createElement('span');
          glyph.className = 'poi-glyph';
          glyph.setAttribute('aria-hidden', 'true');
          glyph.textContent = CATEGORY_BADGE[category];
          button.appendChild(glyph);

          const tip = document.createElement('span');
          tip.className = 'poi-tip';
          tip.textContent = place.name;
          button.appendChild(tip);

          button.addEventListener('click', (e) => {
            e.stopPropagation();
            onPlaceSelectRef.current({ category, place });
          });

          const marker = new maplibregl.Marker({ element: button, anchor: 'center' })
            .setLngLat([place.lng, place.lat])
            .addTo(map);

          current.set(key, { marker, button, category, place });
        });
      },

      highlightSnap(id) {
        snapMarkersRef.current.forEach((entry, entryId) => {
          const el = entry.marker.getElement();
          el.classList.toggle('is-current', entryId === id);
          el.style.zIndex = entryId === id ? '5' : '';
        });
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
      placeMarkersRef.current.forEach((entry) => entry.marker.remove());
      placeMarkersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, [cities, onMapReady]);

  return <div ref={containerRef} className="map-container" />;
}
