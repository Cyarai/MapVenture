'use client';

import { useState } from 'react';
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
}

type Item = {
  id?: string;
  name: string;
  description: string;
  photoUrl?: string;
  photoCredit?: PhotoCredit;
  lat?: number;
  lng?: number;
};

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
  const live = status === 'ready' ? places : null;

  const pick = (liveItems: Item[] | undefined, curated: Item[] | undefined) => {
    if (liveItems && liveItems.length > 0) return { items: liveItems, isLive: true };
    return { items: curated ?? [], isLive: false };
  };

  const groups = {
    landmarks: pick(live?.landmarks, city?.landmarks),
    eat: pick(live?.eat, city?.restaurants),
    things: pick(
      live?.things,
      city?.activities.map((a) => ({ name: a, description: 'Suggested activity' }))
    ),
  };

  const content = groups[tab];

  const emptyMessage =
    status === 'loading'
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

export default function ResultCard({
  result,
  onCityClick,
  onPlaceSelect,
  onReset,
  selectedPlaceId,
  isWeatherLoading,
  pin,
  places,
  placesStatus,
}: Props) {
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
