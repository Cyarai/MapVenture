import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, BackHandler, Keyboard, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { reverseGeocode, searchGeocode, fetchNearby, type GeocodeResult } from './src/api';
import { CITIES } from './src/cities';
import { API_CONFIGURED } from './src/config';
import { filterNearby, type Facet } from './src/facets';
import { haversine } from './src/geo';
import { getDevicePosition } from './src/location';
import { discardPhoto, exifPosition, loadSnaps, saveSnaps, storePhoto } from './src/snaps';
import { colors, radius, shadow, text } from './src/theme';
import { fetchCurrentWeather } from './src/weather';
import BottomSheet, { sheetHeights, type SheetIndex } from './src/components/BottomSheet';
import FilterPills from './src/components/FilterPills';
import { CloseIcon } from './src/components/icons';
import MapCanvas, { type MapCanvasHandle, type PlaceFilter } from './src/components/MapCanvas';
import MapControls from './src/components/MapControls';
import PlaceCard from './src/components/PlaceCard';
import ResultPanel from './src/components/ResultPanel';
import SearchBar from './src/components/SearchBar';
import SnapComposer, { type SnapDraft } from './src/components/SnapComposer';
import SnapDock from './src/components/SnapDock';
import SnapViewer from './src/components/SnapViewer';
import TripReplay from './src/components/TripReplay';
import type { City, NearbyPlaces, PlacesStatus, SearchResult, SelectedPlace, Snap } from './src/types';

const REPLAY_INSET = 330;

function Root() {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const heights = useMemo(() => sheetHeights(screenHeight, insets.bottom), [screenHeight, insets.bottom]);

  const mapRef = useRef<MapCanvasHandle>(null);
  const requestId = useRef(0);

  const [sheetIndex, setSheetIndex] = useState<SheetIndex>(0);
  const [pin, setPin] = useState<{ lng: number; lat: number } | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [satellite, setSatellite] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [places, setPlaces] = useState<NearbyPlaces | null>(null);
  const [placesStatus, setPlacesStatus] = useState<PlacesStatus>('idle');
  const [filter, setFilter] = useState<PlaceFilter>('all');
  const [facets, setFacets] = useState<ReadonlySet<Facet>>(new Set());
  const [selected, setSelected] = useState<SelectedPlace | null>(null);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);

  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<SnapDraft | null>(null);
  const [draftError, setDraftError] = useState('');
  const [snapBusy, setSnapBusy] = useState(false);
  const [replay, setReplay] = useState<{ index: number; playing: boolean } | null>(null);

  const replaySnaps = useMemo(
    () => snaps.filter((s) => s.lat !== undefined && s.lng !== undefined).sort((a, b) => a.timestamp - b.timestamp),
    [snaps]
  );
  const utcOffset = result?.weather?.utcOffsetSeconds;
  const visiblePlaces = useMemo(() => filterNearby(places, facets, utcOffset), [places, facets, utcOffset]);
  const toggleFacet = useCallback((facet: Facet) => {
    setFacets((prev) => {
      const next = new Set(prev);
      if (next.has(facet)) next.delete(facet);
      else next.add(facet);
      return next;
    });
  }, []);
  const clearFacets = useCallback(() => setFacets(new Set()), []);
  const viewing = snaps.find((s) => s.id === viewingId) ?? null;
  const currentSnapId = replay ? (replaySnaps[replay.index]?.id ?? null) : null;

  const sheetVisibleHeight = replay ? 0 : heights[sheetIndex];
  const mapInset = replay ? REPLAY_INSET : Math.min(sheetVisibleHeight, heights[1]);

  useEffect(() => {
    void loadSnaps().then(setSnaps);
  }, []);

  /* ---------- exploring a place ---------- */

  const handlePinDrop = useCallback(
    async (lng: number, lat: number, meta?: { label?: string; sub?: string; zoom?: number }) => {
      Keyboard.dismiss();
      setPin({ lng, lat });
      setSelected(null);
      setFilter('all');
      setSheetIndex(1);

      const ranked = CITIES.map((city) => ({ city, distance: haversine(lat, lng, city.lat, city.lng) })).sort(
        (a, b) => a.distance - b.distance
      );
      const nearest = ranked[0];
      const isNearCity = nearest.distance <= 50;

      setResult(
        isNearCity
          ? { type: 'city', city: nearest.city, distance: nearest.distance, weather: null }
          : {
              type: 'distant',
              nearest: ranked.slice(0, 3),
              placeLabel: meta?.label || 'Locating place…',
              placeSub: meta?.sub || `${lat.toFixed(3)}°, ${lng.toFixed(3)}°`,
              weather: null,
            }
      );
      mapRef.current?.flyTo(lng, lat, meta?.zoom ?? (isNearCity || meta?.label ? 12 : 11), heights[1]);

      const current = ++requestId.current;
      const isCurrent = () => requestId.current === current;

      setPlaces(null);
      setPlacesStatus('loading');
      setWeatherLoading(true);

      const weatherTask = fetchCurrentWeather(lat, lng).then((weather) => {
        if (!isCurrent()) return;
        setResult((prev) => (prev ? { ...prev, weather } : null));
        setWeatherLoading(false);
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
                  ? { ...prev, placeLabel: rev.name, placeSub: rev.subtitle || prev.placeSub }
                  : prev
              );
            })
          : Promise.resolve();
      await Promise.all([weatherTask, placesTask, reverseTask]);
    },
    [heights]
  );

  const handleSearch = useCallback(
    async (query: string) => {
      setSearching(true);
      try {
        const q = query.toLowerCase();
        const local = CITIES.find((c) => c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q));
        if (local) {
          await handlePinDrop(local.lng, local.lat, { zoom: 12 });
          return;
        }
        const geo = (await searchGeocode(query))[0];
        if (geo) {
          await handlePinDrop(geo.lng, geo.lat, { label: geo.name, sub: geo.subtitle, zoom: 12 });
        } else {
          setResult({
            type: 'not-found',
            label: API_CONFIGURED ? `No results for “${query}”` : 'Search needs the Mapventure server',
          });
          setSheetIndex(1);
        }
      } finally {
        setSearching(false);
      }
    },
    [handlePinDrop]
  );

  const handlePickResult = useCallback(
    (r: GeocodeResult) => handlePinDrop(r.lng, r.lat, { label: r.name, sub: r.subtitle, zoom: 12 }),
    [handlePinDrop]
  );

  const handlePickCity = useCallback((city: City) => handlePinDrop(city.lng, city.lat, { zoom: 12 }), [handlePinDrop]);

  const handleSelectPlace = useCallback((sel: SelectedPlace) => {
    setSelected(sel);
    setSheetIndex((i) => (i === 2 ? 1 : i));
    mapRef.current?.flyTo(sel.place.lng, sel.place.lat, 15, heights[1]);
  }, [heights]);

  const handleLocateMe = useCallback(async () => {
    if (locating) return;
    setLocating(true);
    try {
      const pos = await getDevicePosition();
      if (!pos) {
        Alert.alert('Location unavailable', 'Allow location access in Settings, or tap the map to choose a place instead.');
        return;
      }
      await handlePinDrop(pos.lng, pos.lat, { zoom: 14 });
    } finally {
      setLocating(false);
    }
  }, [handlePinDrop, locating]);

  const handleClear = useCallback(() => {
    requestId.current += 1;
    setPin(null);
    setResult(null);
    setPlaces(null);
    setPlacesStatus('idle');
    setSelected(null);
    setFilter('all');
    setFacets(new Set());
    setWeatherLoading(false);
    setSheetIndex(0);
    mapRef.current?.reset();
  }, []);

  /* ---------- snaps ---------- */

  const pickPhoto = useCallback(async (source: 'camera' | 'library') => {
    setSnapBusy(true);
    try {
      let picked: ImagePicker.ImagePickerResult;
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Camera access is off', 'Allow camera access in Settings to take photos.');
          return;
        }
        picked = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
      } else {
        picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, exif: true });
      }
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      const [photoFile, device] = await Promise.all([storePhoto(asset.uri, asset.width, asset.height), getDevicePosition()]);
      setDraftError('');
      setDraft({ photoFile, fromCamera: source === 'camera', device, photo: exifPosition(asset.exif) });
    } catch {
      Alert.alert('Could not read the photo', 'Try a different photo.');
    } finally {
      setSnapBusy(false);
    }
  }, []);

  const handleAddSnap = useCallback(() => {
    Alert.alert('Add a snap', 'Where is the photo coming from?', [
      { text: 'Take a photo', onPress: () => void pickPhoto('camera') },
      { text: 'Choose from library', onPress: () => void pickPhoto('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, [pickPhoto]);

  const handleCancelDraft = useCallback(() => {
    if (draft) discardPhoto(draft.photoFile);
    setDraft(null);
  }, [draft]);

  const handleSaveSnap = useCallback(
    async (snap: Snap) => {
      try {
        const kept = await saveSnaps([snap, ...snaps], snaps);
        if (kept[0]?.id !== snap.id) {
          setDraftError('Could not save this snap. Try again.');
          return;
        }
        setSnaps(kept);
        setDraft(null);
        if (snap.lat !== undefined && snap.lng !== undefined) mapRef.current?.flyTo(snap.lng, snap.lat, 15, heights[1]);
      } catch {
        setDraftError('Phone storage could not be written. Free some space and try again.');
      }
    },
    [snaps, heights]
  );

  const handleDeleteSnap = useCallback(
    async (snap: Snap) => {
      setViewingId(null);
      setSnaps(await saveSnaps(snaps.filter((s) => s.id !== snap.id), snaps));
    },
    [snaps]
  );

  const handleShowSnap = useCallback((snap: Snap) => {
    setViewingId(null);
    if (snap.lat !== undefined && snap.lng !== undefined) mapRef.current?.flyTo(snap.lng, snap.lat, 15, heights[1]);
  }, [heights]);

  /* ---------- replay ---------- */

  const handleExitReplay = useCallback(() => setReplay(null), []);

  const handleStartReplay = useCallback(async () => {
    if (replaySnaps.length < 2) return;
    Keyboard.dismiss();
    setSelected(null);
    const reduce = await AccessibilityInfo.isReduceMotionEnabled();
    setReplay({ index: 0, playing: !reduce });
  }, [replaySnaps.length]);

  const handleReplayStep = useCallback((index: number) => setReplay((p) => (p ? { ...p, index } : p)), []);
  const handleReplayPlaying = useCallback((playing: boolean) => setReplay((p) => (p ? { ...p, playing } : p)), []);
  const handleReplayToggle = useCallback(() => {
    setReplay((p) => {
      if (!p) return p;
      if (p.playing) return { ...p, playing: false };
      return { index: p.index >= replaySnaps.length - 1 ? 0 : p.index, playing: true };
    });
  }, [replaySnaps.length]);

  const replayIndex = replay ? replay.index : null;
  useEffect(() => {
    if (replayIndex === null) return;
    const snap = replaySnaps[replayIndex];
    if (!snap) {
      setReplay(null);
      return;
    }
    mapRef.current?.flyTo(snap.lng as number, snap.lat as number, 15, REPLAY_INSET);
  }, [replayIndex, replaySnaps]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (replay) {
        setReplay(null);
        return true;
      }
      if (selected) {
        setSelected(null);
        return true;
      }
      if (sheetIndex > 0) {
        setSheetIndex(0);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [replay, selected, sheetIndex]);

  /* ---------- render ---------- */

  const showHint = !pin && !hintDismissed && !replay;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <MapCanvas
        ref={mapRef}
        satellite={satellite}
        cities={CITIES}
        pin={pin}
        places={visiblePlaces}
        filter={filter}
        selectedId={selected?.place.id ?? null}
        snaps={snaps}
        currentSnapId={currentSnapId}
        bottomInset={mapInset}
        topInset={insets.top}
        onPress={(lng, lat) => {
          if (!replay) void handlePinDrop(lng, lat);
        }}
        onSelectPlace={handleSelectPlace}
        onSnapPress={setViewingId}
        onCityPress={handlePickCity}
      />

      {!replay && visiblePlaces && placesStatus === 'ready' && (
        <View style={[styles.topRow, { top: insets.top + 30 }]}>
          <FilterPills places={visiblePlaces} value={filter} onChange={setFilter} />
        </View>
      )}

      {showHint && (
        <View style={[styles.hint, shadow.tool, { top: insets.top + 30 }]} accessibilityRole="alert">
          <Text style={styles.hintText}>
            {API_CONFIGURED
              ? 'Tap anywhere on the map to explore weather and nearby places'
              : 'Tap the map for weather. Set EXPO_PUBLIC_API_URL to enable search and nearby places.'}
          </Text>
          <Pressable onPress={() => setHintDismissed(true)} accessibilityRole="button" accessibilityLabel="Dismiss tip" hitSlop={10}>
            <CloseIcon size={18} color={colors.mut} />
          </Pressable>
        </View>
      )}

      {!replay && (
        <View style={[styles.controls, { top: insets.top + 88 }]}>
          <MapControls
            satellite={satellite}
            locating={locating}
            onToggleStyle={() => setSatellite((v) => !v)}
            onLocate={() => void handleLocateMe()}
            onZoomIn={() => mapRef.current?.zoomBy(1)}
            onZoomOut={() => mapRef.current?.zoomBy(-1)}
            onReset={handleClear}
          />
        </View>
      )}

      {selected && !replay && sheetIndex < 2 && (
        <PlaceCard selected={selected} pin={pin} bottom={sheetVisibleHeight + 12} onClose={() => setSelected(null)} />
      )}

      <BottomSheet
        index={sheetIndex}
        onIndexChange={setSheetIndex}
        visible={!replay}
        header={
          <SearchBar
            cities={CITIES}
            busy={searching}
            onSubmit={(q) => void handleSearch(q)}
            onPickCity={(c) => void handlePickCity(c)}
            onPickResult={(r) => void handlePickResult(r)}
            onFocus={() => setSheetIndex(2)}
          />
        }
      >
        {result ? (
          <ResultPanel
            result={result}
            pin={pin}
            places={places}
            placesStatus={placesStatus}
            weatherLoading={weatherLoading}
            onCityPress={(c) => void handlePickCity(c)}
            onSelectPlace={handleSelectPlace}
            facets={facets}
            onToggleFacet={toggleFacet}
            onClearFacets={clearFacets}
          />
        ) : (
          <View style={{ paddingTop: 4 }}>
            <Text style={text.kicker}>Explore</Text>
            <Text style={text.title}>Where to?</Text>
            <Text style={[text.small, { marginTop: 6 }]}>
              Search a destination, tap the map, or start with one of these curated guides.
            </Text>
            <View style={styles.cityGrid}>
              {CITIES.map((c) => (
                <Pressable key={c.name} onPress={() => void handlePickCity(c)} accessibilityRole="button" style={({ pressed }) => [styles.cityChip, pressed && { opacity: 0.7 }]}>
                  <Text style={styles.cityChipText}>{c.name}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <SnapDock
          snaps={snaps}
          busy={snapBusy}
          canReplay={replaySnaps.length >= 2}
          onAdd={handleAddSnap}
          onReplay={() => void handleStartReplay()}
          onOpen={(s) => setViewingId(s.id)}
        />
      </BottomSheet>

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

      <SnapComposer
        draft={draft}
        pin={pin}
        city={result?.type === 'city' ? result.city : undefined}
        error={draftError}
        onCancel={handleCancelDraft}
        onSave={(s) => void handleSaveSnap(s)}
      />
      <SnapViewer snap={viewing} onClose={() => setViewingId(null)} onDelete={(s) => void handleDeleteSnap(s)} onShowOnMap={handleShowSnap} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topRow: { position: 'absolute', left: 0, right: 0 },
  hint: {
    position: 'absolute',
    left: 12,
    right: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: colors.paper,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
  },
  hintText: { flex: 1, fontSize: 13.5, color: colors.ink, fontWeight: '600' },
  controls: { position: 'absolute', right: 12 },
  cityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  cityChip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.lagoon },
  cityChipText: { fontSize: 14.5, fontWeight: '700', color: colors.lagoonDark },
});
