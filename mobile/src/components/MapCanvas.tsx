import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Camera,
  Map,
  ViewAnnotation,
  type CameraRef,
  type MapProps,
  type MapRef,
} from '@maplibre/maplibre-react-native';
import { MAP_STYLE_URL, SATELLITE_MAX_TILE_ZOOM } from '../config';
import { snapPhotoUri } from '../snaps';
import { COLOR_BY_CATEGORY, colors } from '../theme';
import type { City, NearbyPlaces, PlaceCategory, SelectedPlace, Snap } from '../types';
import { PinGlyph } from './icons';

export type PlaceFilter = 'all' | PlaceCategory;

export interface MapCanvasHandle {
  flyTo(lng: number, lat: number, zoom?: number, bottomInset?: number): void;
  zoomBy(delta: number): void;
  reset(): void;
  showAttribution(): void;
}

interface Props {
  ref?: Ref<MapCanvasHandle>;
  satellite: boolean;
  cities: City[];
  pin: { lng: number; lat: number } | null;
  places: NearbyPlaces | null;
  filter: PlaceFilter;
  selectedId: string | null;
  snaps: Snap[];
  currentSnapId: string | null;
  bottomInset: number;
  topInset: number;
  onPress: (lng: number, lat: number) => void;
  onSelectPlace: (selected: SelectedPlace) => void;
  onSnapPress: (id: string) => void;
  onCityPress: (city: City) => void;
}

const SATELLITE_STYLE: MapProps['mapStyle'] = {
  version: 8,
  sources: {
    imagery: {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: SATELLITE_MAX_TILE_ZOOM,
    },
  },
  layers: [{ id: 'imagery', type: 'raster', source: 'imagery' }],
};

const WORLD_VIEW = { center: [12, 25] as [number, number], zoom: 1.4 };
const CAPTION_MIN_ZOOM = 12;
const SNAP_SIZE = 48;
const CAPTION_MAX_WIDTH = 150;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export default function MapCanvas({
  ref,
  satellite,
  cities,
  pin,
  places,
  filter,
  selectedId,
  snaps,
  currentSnapId,
  bottomInset,
  topInset,
  onPress,
  onSelectPlace,
  onSnapPress,
  onCityPress,
}: Props) {
  const mapRef = useRef<MapRef>(null);
  const cameraRef = useRef<CameraRef>(null);
  const insetRef = useRef(bottomInset);
  insetRef.current = bottomInset;
  const [zoom, setZoom] = useState(WORLD_VIEW.zoom);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const [captionIds, setCaptionIds] = useState<Set<string>>(new Set());

  useImperativeHandle(
    ref,
    () => ({
      flyTo(lng, lat, z = 12, inset) {
        cameraRef.current?.flyTo({
          center: [lng, lat],
          zoom: z,
          duration: 1400,
          padding: { top: 0, left: 0, right: 0, bottom: inset ?? insetRef.current },
        });
      },
      zoomBy(delta) {
        cameraRef.current?.zoomTo(Math.max(0.5, Math.min(19, zoomRef.current + delta)), { duration: 250 });
      },
      reset() {
        cameraRef.current?.flyTo({
          center: WORLD_VIEW.center,
          zoom: WORLD_VIEW.zoom,
          duration: 1400,
          padding: { top: 0, left: 0, right: 0, bottom: 0 },
        });
      },
      showAttribution() {
        void mapRef.current?.showAttribution();
      },
    }),
    []
  );

  const located = useMemo(
    () => snaps.filter((s) => s.lat !== undefined && s.lng !== undefined),
    [snaps]
  );

  // Decide which snap captions fit without covering other captions or photos.
  const layoutCaptions = useCallback(async () => {
    const map = mapRef.current;
    if (!map || zoomRef.current < CAPTION_MIN_ZOOM) {
      setCaptionIds((prev) => (prev.size ? new Set() : prev));
      return;
    }
    const ordered = [...located].sort((a, b) => b.timestamp - a.timestamp);
    const points = await Promise.all(
      ordered.map((s) => map.project([s.lng as number, s.lat as number]))
    );
    const circles: Box[] = points.map(([x, y]) => ({
      x: x - SNAP_SIZE / 2,
      y: y - SNAP_SIZE / 2,
      w: SNAP_SIZE,
      h: SNAP_SIZE,
    }));
    const placed: Box[] = [];
    const shown = new Set<string>();
    ordered.forEach((snap, i) => {
      if (!snap.caption) return;
      const w = Math.min(CAPTION_MAX_WIDTH, snap.caption.length * 7 + 20);
      const box: Box = { x: points[i][0] + SNAP_SIZE / 2 + 6, y: points[i][1] - 12, w, h: 24 };
      const clear =
        !placed.some((o) => overlaps(box, o)) &&
        !circles.some((c, j) => j !== i && overlaps(box, c));
      if (clear) {
        placed.push(box);
        shown.add(snap.id);
      }
    });
    setCaptionIds(shown);
  }, [located]);

  useEffect(() => {
    void layoutCaptions();
  }, [layoutCaptions, zoom]);

  const visiblePlaces = useMemo(() => {
    if (!places) return [];
    const all: SelectedPlace[] = [
      ...places.landmarks.map((place) => ({ category: 'landmarks' as const, place })),
      ...places.eat.map((place) => ({ category: 'eat' as const, place })),
      ...places.things.map((place) => ({ category: 'things' as const, place })),
    ];
    return filter === 'all' ? all : all.filter((p) => p.category === filter);
  }, [places, filter]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Map
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        mapStyle={satellite ? SATELLITE_STYLE : MAP_STYLE_URL}
        attribution={false}
        logo={false}
        compass={false}
        onPress={(e) => {
          const [lng, lat] = e.nativeEvent.lngLat;
          onPress(lng, lat);
        }}
        onRegionDidChange={(e) => setZoom(e.nativeEvent.zoom)}
      >
        <Camera ref={cameraRef} initialViewState={WORLD_VIEW} />

        {zoom < 6 &&
          cities.map((city) => (
            <ViewAnnotation
              key={city.name}
              id={`city-${city.name}`}
              lngLat={[city.lng, city.lat]}
              anchor="bottom"
              onPress={() => onCityPress(city)}
            >
              <View style={styles.city} accessible accessibilityRole="button" accessibilityLabel={`${city.name}, ${city.country}`}>
                <Text style={styles.cityText}>{city.name}</Text>
                <View style={styles.cityDot} />
              </View>
            </ViewAnnotation>
          ))}

        {visiblePlaces.map((sel) => {
          const isSelected = sel.place.id === selectedId;
          return (
            <ViewAnnotation
              key={sel.place.id}
              id={`place-${sel.place.id}`}
              lngLat={[sel.place.lng, sel.place.lat]}
              onPress={() => onSelectPlace(sel)}
            >
              <View
                accessible
                accessibilityRole="button"
                accessibilityLabel={sel.place.name}
                style={[
                  styles.placeDot,
                  { backgroundColor: COLOR_BY_CATEGORY[sel.category] },
                  isSelected && styles.placeDotSelected,
                ]}
              />
            </ViewAnnotation>
          );
        })}

        {located.map((snap) => {
          const current = snap.id === currentSnapId;
          return (
            <ViewAnnotation
              key={snap.id}
              id={`snap-${snap.id}`}
              lngLat={[snap.lng as number, snap.lat as number]}
              anchor="left"
              offset={[-SNAP_SIZE / 2, 0]}
              onPress={() => onSnapPress(snap.id)}
            >
              <View style={styles.snapRow} accessible accessibilityRole="button" accessibilityLabel={`Photo snap: ${snap.placeName}${snap.caption ? `. ${snap.caption}` : ''}`}>
                <View style={[styles.snapRing, current && styles.snapRingCurrent]}>
                  <Image source={{ uri: snapPhotoUri(snap) }} style={styles.snapImg} />
                </View>
                {captionIds.has(snap.id) && snap.caption ? (
                  <View style={styles.snapCaption}>
                    <Text numberOfLines={1} style={styles.snapCaptionText}>
                      {snap.caption}
                    </Text>
                  </View>
                ) : null}
              </View>
            </ViewAnnotation>
          );
        })}

        {pin && (
          <ViewAnnotation id="pin" lngLat={[pin.lng, pin.lat]} anchor="bottom">
            <View pointerEvents="none">
              <PinGlyph size={44} />
            </View>
          </ViewAnnotation>
        )}
      </Map>

      <Pressable
        onPress={() => mapRef.current?.showAttribution()}
        accessibilityRole="button"
        accessibilityLabel="Map credits"
        style={[styles.credit, { top: topInset + 4 }]}
        hitSlop={8}
      >
        <Text style={styles.creditText}>
          {satellite ? '© Esri, Maxar, Earthstar Geographics' : '© OpenFreeMap © OpenMapTiles © OpenStreetMap contributors'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  city: { alignItems: 'center' },
  cityText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
    backgroundColor: 'rgba(251,250,247,0.92)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    overflow: 'hidden',
  },
  cityDot: {
    width: 12,
    height: 12,
    marginTop: 3,
    borderRadius: 6,
    backgroundColor: colors.lagoon,
    borderWidth: 2,
    borderColor: '#fff',
  },
  placeDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: '#fff',
  },
  placeDotSelected: { transform: [{ scale: 1.5 }], borderColor: colors.ink },
  snapRow: { flexDirection: 'row', alignItems: 'center' },
  snapRing: {
    width: SNAP_SIZE,
    height: SNAP_SIZE,
    borderRadius: SNAP_SIZE / 2,
    borderWidth: 3,
    borderColor: colors.pin,
    backgroundColor: colors.mist2,
    overflow: 'hidden',
  },
  snapRingCurrent: { borderColor: colors.lagoon, transform: [{ scale: 1.25 }] },
  snapImg: { width: '100%', height: '100%' },
  snapCaption: {
    marginLeft: 8,
    maxWidth: CAPTION_MAX_WIDTH,
    backgroundColor: 'rgba(251,250,247,0.95)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  snapCaptionText: { fontSize: 12, fontWeight: '600', color: colors.ink },
  credit: {
    position: 'absolute',
    top: 4,
    left: 8,
    maxWidth: '75%',
    backgroundColor: 'rgba(251,250,247,0.8)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  creditText: { fontSize: 10, color: colors.ink },
});
