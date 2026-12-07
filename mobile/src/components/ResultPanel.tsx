import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { API_CONFIGURED, safeImageUrl } from '../config';
import { FACETS_BY_CATEGORY, FACET_LABELS, facetBadges, filterByFacets, type Facet } from '../facets';
import { getOpenStatus } from '../openingHours';
import { colors, COLOR_BY_CATEGORY, radius, text } from '../theme';
import type {
  City,
  Place,
  NearbyPlaces,
  PhotoCredit,
  PlaceCategory,
  PlacesStatus,
  SearchResult,
  SelectedPlace,
  WeatherData,
} from '../types';
import { DropIcon, FoodIcon, LandmarkIcon, TreeIcon, WindIcon } from './icons';

interface Item {
  id?: string;
  name: string;
  description: string;
  photoUrl?: string;
  photoCredit?: PhotoCredit;
  lat?: number;
  lng?: number;
  hours?: string;
  diet?: Place['diet'];
  wheelchair?: Place['wheelchair'];
}

const TABS: { id: PlaceCategory; label: string }[] = [
  { id: 'landmarks', label: 'Landmarks' },
  { id: 'eat', label: 'Eat' },
  { id: 'things', label: 'Do' },
];

function RowMeta({ item, utcOffset }: { item: Item; utcOffset?: number }) {
  const status = item.hours ? getOpenStatus(item.hours, utcOffset) : null;
  const badges = facetBadges(item);
  const showStatus = status && status.state !== 'unknown';
  if (!showStatus && badges.length === 0) return null;
  return (
    <View style={styles.meta}>
      {showStatus && (
        <Text style={[styles.status, status.state === 'open' ? styles.statusOpen : styles.statusClosed]}>{status.label}</Text>
      )}
      {badges.map((b) => (
        <Text key={b} style={styles.tag}>
          {b}
        </Text>
      ))}
    </View>
  );
}

function CategoryTile({ category }: { category: PlaceCategory }) {
  const color = COLOR_BY_CATEGORY[category];
  const Icon = category === 'eat' ? FoodIcon : category === 'things' ? TreeIcon : LandmarkIcon;
  return (
    <View style={[styles.thumb, styles.tile]}>
      <Icon size={24} color={color} />
    </View>
  );
}

function WeatherChips({ weather, loading }: { weather: WeatherData | null | undefined; loading?: boolean }) {
  if (loading) {
    return (
      <View style={styles.chips}>
        <View style={styles.chip}>
          <ActivityIndicator size="small" color={colors.lagoon} />
          <Text style={styles.chipText}>Checking live weather…</Text>
        </View>
      </View>
    );
  }
  if (!weather) return null;
  return (
    <View style={styles.chips}>
      <View
        style={[styles.chip, styles.chipLive]}
        accessible
        accessibilityLabel={`Current weather: ${weather.temperature} degrees Celsius, ${weather.condition}`}
      >
        <View style={styles.liveDot} />
        <Text style={[styles.chipText, { color: colors.lagoonDark }]}>
          {weather.temperature}°C · {weather.condition}
        </Text>
      </View>
      <View style={styles.chip} accessible accessibilityLabel={`Humidity ${weather.humidity} percent`}>
        <DropIcon size={16} color={colors.mut} />
        <Text style={styles.chipText}>{weather.humidity}%</Text>
      </View>
      <View style={styles.chip} accessible accessibilityLabel={`Wind ${weather.windSpeed} kilometres per hour`}>
        <WindIcon size={16} color={colors.mut} />
        <Text style={styles.chipText}>{weather.windSpeed} km/h</Text>
      </View>
    </View>
  );
}

interface FacetProps {
  facets: ReadonlySet<Facet>;
  onToggleFacet: (facet: Facet) => void;
  onClearFacets: () => void;
  utcOffset?: number;
}

function GuideTabs({
  city,
  places,
  status,
  onSelectPlace,
  facets,
  onToggleFacet,
  onClearFacets,
  utcOffset,
}: {
  city?: City;
  places: NearbyPlaces | null;
  status: PlacesStatus;
  onSelectPlace: (selected: SelectedPlace) => void;
} & FacetProps) {
  const [tab, setTab] = useState<PlaceCategory>('landmarks');
  const live = status === 'ready' ? places : null;

  const pick = (category: PlaceCategory, liveItems: Place[] | undefined, curated: Item[] | undefined) =>
    liveItems && liveItems.length > 0
      ? {
          items: filterByFacets(liveItems, category, facets, utcOffset) as Item[],
          isLive: true,
          total: liveItems.length,
        }
      : { items: curated ?? [], isLive: false, total: curated?.length ?? 0 };

  const groups = {
    landmarks: pick('landmarks', live?.landmarks, city?.landmarks),
    eat: pick('eat', live?.eat, city?.restaurants),
    things: pick(
      'things',
      live?.things,
      city?.activities.map((a) => ({ name: a, description: 'Suggested activity' }))
    ),
  };
  const content = groups[tab];
  const counts = {
    landmarks: groups.landmarks.items.length,
    eat: groups.eat.items.length,
    things: groups.things.items.length,
  };

  const filteredOut = content.isLive && content.total > 0 && content.items.length === 0;
  const tabFacets = FACETS_BY_CATEGORY[tab];
  const anyFacet = tabFacets.some((f) => facets.has(f));

  const emptyMessage = filteredOut
    ? 'No places match these filters. Many places have no hours or details on OpenStreetMap.'
    : status === 'loading'
      ? 'Finding places nearby…'
      : status === 'error'
        ? API_CONFIGURED
          ? 'Nearby places could not be loaded right now.'
          : 'Nearby places need the Mapventure server. Set EXPO_PUBLIC_API_URL to enable them.'
        : 'No places found near this pin.';

  const hero = content.items.find((i) => safeImageUrl(i.photoUrl));
  const credits = Array.from(
    new Set(content.items.filter((i) => safeImageUrl(i.photoUrl) && i.photoCredit).map((i) => i.photoCredit))
  );

  return (
    <View style={{ marginTop: 16 }}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => setTab(t.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t.id }}
            style={[styles.tab, tab === t.id && styles.tabOn]}
          >
            <Text style={[styles.tabText, tab === t.id && styles.tabTextOn]}>
              {t.label}
              {counts[t.id] > 0 ? <Text style={styles.tabCount}>{`  ${counts[t.id]}`}</Text> : null}
            </Text>
          </Pressable>
        ))}
      </View>

      {content.isLive && (
        <View style={styles.facets} accessibilityLabel="Filter places">
          {tabFacets.map((f) => {
            const on = facets.has(f);
            return (
              <Pressable
                key={f}
                onPress={() => onToggleFacet(f)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.facet, on && styles.facetOn]}
              >
                <Text style={[styles.facetText, on && styles.facetTextOn]}>{FACET_LABELS[f]}</Text>
              </Pressable>
            );
          })}
          {anyFacet && (
            <Pressable onPress={onClearFacets} accessibilityRole="button" style={styles.facetClear} hitSlop={8}>
              <Text style={styles.facetClearText}>Clear</Text>
            </Pressable>
          )}
        </View>
      )}

      {hero && safeImageUrl(hero.photoUrl) && (
        <View style={styles.hero}>
          <Image source={{ uri: safeImageUrl(hero.photoUrl) }} style={StyleSheet.absoluteFill} accessibilityLabel={hero.name} />
          <Text style={styles.heroCaption} numberOfLines={1}>
            {hero.name}
          </Text>
        </View>
      )}

      {content.items.length > 0 ? (
        content.items.map((item, i) => {
          const photo = safeImageUrl(item.photoUrl);
          const canSelect = item.lat !== undefined && item.lng !== undefined;
          return (
            <Pressable
              key={`${item.name}-${i}`}
              disabled={!canSelect}
              onPress={() =>
                canSelect &&
                onSelectPlace({
                  category: tab,
                  place: {
                    id: item.id ?? `${tab}-${i}`,
                    name: item.name,
                    description: item.description,
                    photoUrl: item.photoUrl,
                    photoCredit: item.photoCredit,
                    lat: item.lat as number,
                    lng: item.lng as number,
                    hours: item.hours,
                    diet: item.diet,
                    wheelchair: item.wheelchair,
                  },
                })
              }
              accessibilityRole={canSelect ? 'button' : 'text'}
              accessibilityLabel={`${item.name}. ${item.description}`}
              style={({ pressed }) => [styles.row, pressed && canSelect && styles.rowPressed]}
            >
              {photo ? <Image source={{ uri: photo }} style={styles.thumb} /> : <CategoryTile category={tab} />}
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={text.small} numberOfLines={2}>
                  {item.description}
                </Text>
                <RowMeta item={item} utcOffset={utcOffset} />
              </View>
            </Pressable>
          );
        })
      ) : (
        <View style={styles.empty} accessibilityLiveRegion="polite">
          {status === 'loading' && <ActivityIndicator color={colors.lagoon} />}
          <Text style={text.small}>{emptyMessage}</Text>
          {filteredOut && (
            <Pressable onPress={onClearFacets} accessibilityRole="button" hitSlop={8}>
              <Text style={styles.facetClearText}>Clear filters</Text>
            </Pressable>
          )}
        </View>
      )}

      {content.items.length > 0 && (
        <Text style={[text.small, { marginTop: 10 }]}>
          {content.isLive
            ? `Tap a place to see it on the map. Data © OpenStreetMap contributors.${credits.length ? ` Photos: ${credits.join(', ')}.` : ''}`
            : 'Curated guide.'}
        </Text>
      )}
    </View>
  );
}

interface Props {
  result: SearchResult;
  pin: { lng: number; lat: number } | null;
  places: NearbyPlaces | null;
  placesStatus: PlacesStatus;
  weatherLoading: boolean;
  onCityPress: (city: City) => void;
  onSelectPlace: (selected: SelectedPlace) => void;
  facets: ReadonlySet<Facet>;
  onToggleFacet: (facet: Facet) => void;
  onClearFacets: () => void;
}

export default function ResultPanel({ result, pin, places, placesStatus, weatherLoading, onCityPress, onSelectPlace, facets, onToggleFacet, onClearFacets }: Props) {
  const facetProps: FacetProps = { facets, onToggleFacet, onClearFacets, utcOffset: result.weather?.utcOffsetSeconds };
  if (result.type === 'not-found') {
    return (
      <View style={{ paddingTop: 8 }}>
        <Text style={text.h2}>{result.label || 'No results found'}</Text>
        <Text style={[text.small, { marginTop: 6 }]}>Try a different city, or tap anywhere on the map to drop a pin.</Text>
      </View>
    );
  }

  if (result.type === 'distant') {
    return (
      <View>
        <Text style={text.kicker}>Live guide</Text>
        <Text style={text.title}>{result.placeLabel || 'Around this pin'}</Text>
        <Text style={[text.small, { marginTop: 4 }]}>{result.placeSub || (pin ? `${pin.lat.toFixed(3)}°, ${pin.lng.toFixed(3)}°` : '')}</Text>
        <WeatherChips weather={result.weather} loading={weatherLoading} />
        <GuideTabs places={places} status={placesStatus} onSelectPlace={onSelectPlace} {...facetProps} />
        {result.nearest && result.nearest.length > 0 && (
          <View style={{ marginTop: 18 }}>
            <Text style={text.small}>Curated guides, closest first</Text>
            <View style={styles.chips}>
              {result.nearest.map(({ city, distance }) => (
                <Pressable key={city.name} onPress={() => onCityPress(city)} accessibilityRole="button" style={styles.cityChip}>
                  <Text style={styles.chipText}>
                    {city.name} · ~{Math.round(distance).toLocaleString()} km
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  }

  const { city, distance = 0 } = result;
  if (!city) return null;
  return (
    <View>
      <Text style={text.kicker}>
        {distance < 50 ? 'At this destination' : `About ${Math.round(distance).toLocaleString()} km away`}
      </Text>
      <Text style={text.title}>{city.name}</Text>
      <Text style={[text.small, { marginTop: 4 }]}>{city.country}</Text>
      <WeatherChips weather={result.weather} loading={weatherLoading} />
      <GuideTabs key={city.name} city={city} places={places} status={placesStatus} onSelectPlace={onSelectPlace} {...facetProps} />
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.paper,
  },
  chipLive: { borderColor: colors.lagoon },
  chipText: { fontSize: 13.5, fontWeight: '600', color: colors.ink },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.live },
  cityChip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.lagoon,
  },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.line },
  tab: { minHeight: 44, justifyContent: 'center', marginRight: 22, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.lagoon },
  tabText: { fontSize: 15, fontWeight: '600', color: colors.mut },
  tabTextOn: { color: colors.ink },
  tabCount: { fontSize: 12, fontWeight: '500', color: colors.mut },
  hero: { height: 150, marginTop: 14, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.mist2, justifyContent: 'flex-end' },
  heroCaption: {
    alignSelf: 'flex-start',
    margin: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.paper,
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.ink,
    overflow: 'hidden',
    maxWidth: '90%',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, marginHorizontal: -10, paddingHorizontal: 10, borderRadius: radius.md },
  rowPressed: { backgroundColor: colors.mist },
  rowTitle: { fontSize: 15.5, fontWeight: '700', color: colors.ink },
  thumb: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.mist2 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  empty: { paddingVertical: 20, gap: 8, alignItems: 'flex-start' },
  facets: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12 },
  facet: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.paper },
  facetOn: { backgroundColor: colors.lagoon, borderColor: colors.lagoon },
  facetText: { fontSize: 13.5, fontWeight: '600', color: colors.ink },
  facetTextOn: { color: colors.onLagoon },
  facetClear: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 6 },
  facetClearText: { fontSize: 13.5, fontWeight: '700', color: colors.lagoon },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 3 },
  status: { fontSize: 12.5, fontWeight: '700' },
  statusOpen: { color: colors.live },
  statusClosed: { color: colors.mut },
  tag: { fontSize: 12, fontWeight: '600', color: colors.mut, backgroundColor: colors.mist, paddingHorizontal: 7, paddingVertical: 1, borderRadius: radius.pill, overflow: 'hidden' },
});
