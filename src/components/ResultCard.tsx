'use client';

import { useState } from 'react';
import type {
  City,
  NearbyPlaces,
  PlacesStatus,
  SearchResult,
  WeatherData,
} from '@/lib/types';
import WeatherWidget from './WeatherWidget';

interface Props {
  result: SearchResult;
  onCityClick: (city: City) => void;
  isWeatherLoading?: boolean;
  pin: { lng: number; lat: number } | null;
  places: NearbyPlaces | null;
  placesStatus: PlacesStatus;
}

type Tab = 'landmarks' | 'eat' | 'do';
type Item = { name: string; description: string; photoUrl?: string };

const TABS: { id: Tab; label: string }[] = [
  { id: 'landmarks', label: 'Landmarks' },
  { id: 'eat', label: 'Eat' },
  { id: 'do', label: 'Do' },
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

function ItemRow({ item, index }: { item: Item; index: number }) {
  return (
    <li className="it">
      {item.photoUrl ? (
        <img className="th" src={item.photoUrl} alt="" loading="lazy" />
      ) : (
        <span className="n" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
      )}
      <div>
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
}: {
  city?: City;
  places: NearbyPlaces | null;
  status: PlacesStatus;
}) {
  const [tab, setTab] = useState<Tab>('landmarks');
  const live = status === 'ready' ? places : null;

  const pick = (liveItems: Item[] | undefined, curated: Item[] | undefined) => {
    if (liveItems && liveItems.length > 0) return { items: liveItems, isLive: true };
    return { items: curated ?? [], isLive: false };
  };

  const content = {
    landmarks: pick(live?.landmarks, city?.landmarks),
    eat: pick(live?.eat, city?.restaurants),
    do: pick(
      live?.things,
      city?.activities.map((a) => ({ name: a, description: 'Suggested activity' }))
    ),
  }[tab];

  const emptyMessage =
    status === 'loading'
      ? 'Finding places nearby…'
      : status === 'error'
        ? 'Nearby places could not be loaded right now.'
        : 'No places found near this pin.';

  const hero = tab === 'landmarks' ? content.items.find((i) => i.photoUrl) : undefined;

  return (
    <div>
      <div className="tabs" role="tablist" aria-label="Place guide">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="guide-panel"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div id="guide-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {hero && <HeroImage item={hero} />}
        {content.items.length > 0 ? (
          <ul className="list">
            {content.items.map((item, i) => (
              <ItemRow key={`${item.name}-${i}`} item={item} index={i} />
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
              ? 'Nearby places from OpenStreetMap. Photos and summaries from Wikipedia.'
              : 'Curated guide.'}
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
}: {
  city: City;
  distance: number;
  weather: WeatherData | null | undefined;
  isWeatherLoading?: boolean;
  places: NearbyPlaces | null;
  placesStatus: PlacesStatus;
}) {
  return (
    <div className="res">
      <div>
        <span className="badge">
          {distance < 50
            ? 'At this destination'
            : `About ${Math.round(distance).toLocaleString()} km away`}
        </span>
        <h2 className="res-title">{city.name}</h2>
        <p className="res-sub">{city.country}</p>
      </div>

      <WeatherWidget weather={weather} isLoading={isWeatherLoading} />
      <GuideTabs city={city} places={places} status={placesStatus} />
    </div>
  );
}

export default function ResultCard({
  result,
  onCityClick,
  isWeatherLoading,
  pin,
  places,
  placesStatus,
}: Props) {
  if (result.type === 'not-found') {
    return (
      <div className="res">
        <h2 className="res-title">{result.label || 'No results found'}</h2>
        <p className="hint">
          Try a different city, or tap anywhere on the map to drop a pin.
        </p>
      </div>
    );
  }

  if (result.type === 'distant') {
    return (
      <div className="res">
        <div>
          <span className="badge">Live guide</span>
          <h2 className="res-title">Around this pin</h2>
          {pin && (
            <p className="res-sub">
              {pin.lat.toFixed(3)}°, {pin.lng.toFixed(3)}°
            </p>
          )}
        </div>
        <WeatherWidget weather={result.weather} isLoading={isWeatherLoading} />
        <GuideTabs places={places} status={placesStatus} />
        <div>
          <p className="hint">Curated guides, closest first:</p>
          <div className="chips">
            {result.nearest?.map(({ city, distance }) => (
              <button key={city.name} onClick={() => onCityClick(city)}>
                {city.name} · ~{Math.round(distance).toLocaleString()} km
              </button>
            ))}
          </div>
        </div>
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
    />
  );
}
