'use client';

import { createContext, useContext, useState } from 'react';
import type {
  City,
  PhotoCredit,
  NearbyPlaces,
  Place,
  PlaceCategory,
  PlacesStatus,
  SearchResult,
  SelectedPlace,
  WeatherData,
} from '@/lib/types';
import {
  FACETS_BY_CATEGORY,
  FACET_LABELS,
  facetBadges,
  filterByFacets,
  type Facet,
} from '@/lib/facets';
import { getOpenStatus } from '@/lib/openingHours';
import WeatherWidget from './WeatherWidget';
import { FoodIcon, LandmarkIcon, TreeIcon } from './icons';

interface Props {
  result: SearchResult;
  onCityClick: (city: City) => void;
  onPlaceSelect: (selected: SelectedPlace) => void;
  onReset: () => void;
  selectedPlaceId: string | null;
  isWeatherLoading?: boolean;
  pin: { lng: number; lat: number } | null;
  places: NearbyPlaces | null;
  placesStatus: PlacesStatus;
  facets: ReadonlySet<Facet>;
  onToggleFacet: (facet: Facet) => void;
  onClearFacets: () => void;
}

type Item = {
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
};

interface FacetState {
  facets: ReadonlySet<Facet>;
  toggle: (facet: Facet) => void;
  clear: () => void;
  utcOffset?: number;
}

const FacetContext = createContext<FacetState>({
  facets: new Set(),
  toggle: () => {},
  clear: () => {},
});

function RowMeta({ item }: { item: Item }) {
  const { utcOffset } = useContext(FacetContext);
  const status = item.hours ? getOpenStatus(item.hours, utcOffset) : null;
  const badges = facetBadges(item);
  const showStatus = status && status.state !== 'unknown';
  if (!showStatus && badges.length === 0) return null;
  return (
    <span className="meta">
      {showStatus && (
        <span className="open-status" data-state={status.state}>
          {status.label}
        </span>
      )}
      {badges.map((b) => (
        <span key={b} className="tag">
          {b}
        </span>
      ))}
    </span>
  );
}

const TABS: { id: PlaceCategory; label: string }[] = [
  { id: 'landmarks', label: 'Landmarks' },
  { id: 'eat', label: 'Eat' },
  { id: 'things', label: 'Do' },
];

function HeroImage({ item }: { item: Item }) {
  if (!item.photoUrl) return null;
  return (
    <figure className="hero">
      <img src={item.photoUrl} alt={item.name} />
      <figcaption>{item.name}</figcaption>
    </figure>
  );
}

function ItemRow({
  item,
  index,
  category,
  selected,
  onSelect,
}: {
  item: Item;
  index: number;
  category: PlaceCategory;
  selected: boolean;
  onSelect?: (selected: SelectedPlace) => void;
}) {
  const thumb = item.photoUrl ? (
    <img className="th" src={item.photoUrl} alt="" loading="lazy" />
  ) : (
    <span className="th th-ph" data-category={category} aria-hidden="true">
      {category === 'eat' ? (
        <FoodIcon />
      ) : category === 'things' ? (
        <TreeIcon />
      ) : (
        <LandmarkIcon />
      )}
    </span>
  );

  if (
    item.id &&
    item.lat !== undefined &&
    item.lng !== undefined &&
    onSelect
  ) {
    const place: Place = {
      id: item.id,
      name: item.name,
      description: item.description,
      photoUrl: item.photoUrl,
      photoCredit: item.photoCredit,
      lat: item.lat,
      lng: item.lng,
      hours: item.hours,
      diet: item.diet,
      wheelchair: item.wheelchair,
    };
    return (
      <li className="it">
        <button
          type="button"
          className="it-btn"
          data-selected={selected}
          aria-pressed={selected}
          onClick={() => onSelect({ category, place })}
        >
          {thumb}
          <span className="it-copy">
            <strong>{item.name}</strong>
            <small>{item.description}</small>
            <RowMeta item={item} />
          </span>
          <span className="it-pin" aria-hidden="true">
            Show
          </span>
        </button>
      </li>
    );
  }

  return (
    <li className="it">
      {thumb}
      <div className="it-copy">
        <strong>{item.name}</strong>
        <small>{item.description}</small>
        <RowMeta item={item} />
      </div>
    </li>
  );
}

function GuideTabs({
  city,
  places,
  status,
  selectedPlaceId,
  onPlaceSelect,
}: {
  city?: City;
  places: NearbyPlaces | null;
  status: PlacesStatus;
  selectedPlaceId: string | null;
  onPlaceSelect: (selected: SelectedPlace) => void;
}) {
  const [tab, setTab] = useState<PlaceCategory>('landmarks');
  const { facets, toggle, clear, utcOffset } = useContext(FacetContext);
  const live = status === 'ready' ? places : null;

  const pick = (
    category: PlaceCategory,
    liveItems: Place[] | undefined,
    curated: Item[] | undefined
  ) => {
    if (liveItems && liveItems.length > 0) {
      return {
        items: filterByFacets(liveItems, category, facets, utcOffset) as Item[],
        isLive: true,
        total: liveItems.length,
      };
    }
    return { items: curated ?? [], isLive: false, total: curated?.length ?? 0 };
  };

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

  const filteredOut = content.isLive && content.total > 0 && content.items.length === 0;
  const tabFacets = FACETS_BY_CATEGORY[tab];
  const anyFacet = tabFacets.some((f) => facets.has(f));

  const emptyMessage = filteredOut
    ? 'No places match these filters. Many places have no hours or details on OpenStreetMap.'
    : status === 'loading'
      ? 'Finding places nearby…'
      : status === 'error'
        ? 'Nearby places could not be loaded right now.'
        : 'No places found near this pin.';

  const hero = content.items.find((i) => i.photoUrl);
  const credits = Array.from(
    new Set(content.items.filter((i) => i.photoUrl && i.photoCredit).map((i) => i.photoCredit))
  );

  return (
    <div>
      <div className="tabs" role="tablist" aria-label="Place guide">
        {TABS.map((t) => {
          const count = groups[t.id].items.length;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {count > 0 && <span className="tab-count">{count}</span>}
            </button>
          );
        })}
      </div>

      <div id="guide-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {content.isLive && (
          <div className="facets" role="group" aria-label="Filter places">
            {tabFacets.map((f) => (
              <button
                key={f}
                type="button"
                className="facet"
                aria-pressed={facets.has(f)}
                onClick={() => toggle(f)}
              >
                {FACET_LABELS[f]}
              </button>
            ))}
            {anyFacet && (
              <button type="button" className="text-link" onClick={clear}>
                Clear
              </button>
            )}
          </div>
        )}
        {hero && <HeroImage item={hero} />}
        {content.items.length > 0 ? (
          <ul className="list">
            {content.items.map((item, i) => (
              <ItemRow
                key={`${item.id ?? item.name}-${i}`}
                item={item}
                index={i}
                category={tab}
                selected={Boolean(item.id && item.id === selectedPlaceId)}
                onSelect={onPlaceSelect}
              />
            ))}
          </ul>
        ) : (
          <p className="hint empty" aria-live="polite">
            {emptyMessage}
            {filteredOut && (
              <>
                {' '}
                <button type="button" className="text-link" onClick={clear}>
                  Clear filters
                </button>
              </>
            )}
          </p>
        )}
        {content.items.length > 0 && (
          <p className="source">
            {content.isLive
              ? `Tap any place to locate it on the map. Data © OpenStreetMap contributors.${
                  credits.length > 0 ? ` Photos: ${credits.join(', ')}.` : ''
                }`
              : 'Curated city guide.'}
          </p>
        )}
      </div>
    </div>
  );
}

function CityResult({
  city,
  distance,
  weather,
  isWeatherLoading,
  places,
  placesStatus,
  selectedPlaceId,
  onPlaceSelect,
  onReset,
}: {
  city: City;
  distance: number;
  weather: WeatherData | null | undefined;
  isWeatherLoading?: boolean;
  places: NearbyPlaces | null;
  placesStatus: PlacesStatus;
  selectedPlaceId: string | null;
  onPlaceSelect: (selected: SelectedPlace) => void;
  onReset: () => void;
}) {
  return (
    <div className="res">
      <div>
        <div className="res-head">
          <span className="badge">
            {distance < 50
              ? 'Featured hub'
              : `About ${Math.round(distance).toLocaleString()} km away`}
          </span>
          <button type="button" className="text-link" onClick={onReset}>
            World view
          </button>
        </div>
        <h2 className="res-title">{city.name}</h2>
        <p className="res-sub">{city.country}</p>
      </div>

      <WeatherWidget weather={weather} isLoading={isWeatherLoading} />
      <GuideTabs
        city={city}
        places={places}
        status={placesStatus}
        selectedPlaceId={selectedPlaceId}
        onPlaceSelect={onPlaceSelect}
      />
    </div>
  );
}

function ResultCardBody({
  result,
  onCityClick,
  onPlaceSelect,
  onReset,
  selectedPlaceId,
  isWeatherLoading,
  pin,
  places,
  placesStatus,
}: Omit<Props, 'facets' | 'onToggleFacet' | 'onClearFacets'>) {
  if (result.type === 'not-found') {
    return (
      <div className="res">
        <div className="res-head">
          <span className="badge">Not found</span>
          <button type="button" className="text-link" onClick={onReset}>
            World view
          </button>
        </div>
        <h2 className="res-title">{result.label || 'No results found'}</h2>
        <p className="hint">
          Try a different city or landmark, or tap anywhere on the map to drop a pin.
        </p>
      </div>
    );
  }

  if (result.type === 'distant') {
    return (
      <div className="res">
        <div>
          <div className="res-head">
            <span className="badge">Live guide</span>
            <button type="button" className="text-link" onClick={onReset}>
              World view
            </button>
          </div>
          <h2 className="res-title">{result.placeLabel || 'Pinned area'}</h2>
          <p className="res-sub">
            {result.placeSub ||
              (pin ? `${pin.lat.toFixed(3)}°, ${pin.lng.toFixed(3)}°` : '')}
          </p>
        </div>
        <WeatherWidget weather={result.weather} isLoading={isWeatherLoading} />
        <GuideTabs
          places={places}
          status={placesStatus}
          selectedPlaceId={selectedPlaceId}
          onPlaceSelect={onPlaceSelect}
        />
        {result.nearest && result.nearest.length > 0 && (
          <div>
            <p className="hint">Featured guides nearby:</p>
            <div className="chips">
              {result.nearest.map(({ city, distance }) => (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => onCityClick(city)}
                >
                  {city.name} · ~{Math.round(distance).toLocaleString()} km
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const { city, distance = 0 } = result;
  if (!city) return null;

  return (
    <CityResult
      key={city.name}
      city={city}
      distance={distance}
      weather={result.weather}
      isWeatherLoading={isWeatherLoading}
      places={places}
      placesStatus={placesStatus}
      selectedPlaceId={selectedPlaceId}
      onPlaceSelect={onPlaceSelect}
      onReset={onReset}
    />
  );
}

export default function ResultCard(props: Props) {
  const { facets, onToggleFacet, onClearFacets, ...rest } = props;
  const utcOffset = props.result.weather?.utcOffsetSeconds;
  return (
    <FacetContext.Provider
      value={{ facets, toggle: onToggleFacet, clear: onClearFacets, utcOffset }}
    >
      <ResultCardBody {...rest} />
    </FacetContext.Provider>
  );
}
