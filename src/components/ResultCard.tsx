'use client';

import type { City, SearchResult } from '@/lib/types';
import type { CSSProperties } from 'react';
import WeatherWidget from './WeatherWidget';

interface Props {
  result: SearchResult;
  onCityClick: (city: City) => void;
  isWeatherLoading?: boolean;
}

function hue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return h;
}

function HeroImage({ landmark }: { landmark: { name: string; photoUrl?: string } }) {
  const h = hue(landmark.name);

  if (landmark.photoUrl) {
    return (
      <figure className="hero">
        <img src={landmark.photoUrl} alt={landmark.name} />
        <figcaption>📍 {landmark.name}</figcaption>
      </figure>
    );
  }

  return (
    <figure className="hero ph" style={{ '--h': h } as CSSProperties}>
      <span className="big" aria-hidden="true">🏛️</span>
      <figcaption>
        📍 {landmark.name}
        <small>Photos & street-level images coming with Phase 3</small>
      </figcaption>
    </figure>
  );
}

function ItemRow({
  item,
  emoji,
}: {
  item: { name: string; description: string; photoUrl?: string };
  emoji: string;
}) {
  const h = hue(item.name);
  return (
    <li className="it">
      {item.photoUrl ? (
        <img className="th" src={item.photoUrl} alt={item.name} loading="lazy" />
      ) : (
        <div
          className="th ph"
          style={{ '--h': h } as CSSProperties}
          aria-hidden="true"
        >
          {emoji}
        </div>
      )}
      <div>
        <strong>{item.name}</strong>
        <small>{item.description}</small>
      </div>
    </li>
  );
}

export default function ResultCard({ result, onCityClick, isWeatherLoading }: Props) {
  if (result.type === 'not-found') {
    return (
      <div className="card res">
        <h2>{result.label || 'No results found'}</h2>
        <p className="hint">Try searching for a different city or tap anywhere on the map to drop a pin.</p>
      </div>
    );
  }

  if (result.type === 'distant') {
    return (
      <div className="card res">
        <div className="res-header">
          <div>
            <span className="badge">Uncharted Area</span>
            <h2>No curated guide here yet</h2>
          </div>
          <WeatherWidget weather={result.weather} isLoading={isWeatherLoading} />
        </div>
        <p className="hint">This demo has detailed guides for 8 world hubs. Explore one of the closest:</p>
        <div className="chips">
          {result.nearest?.map(({ city, distance }) => (
            <button key={city.name} onClick={() => onCityClick(city)}>
              📍 {city.name} (~{Math.round(distance).toLocaleString()} km away)
            </button>
          ))}
        </div>
      </div>
    );
  }

  /* type === 'city' */
  const { city, distance = 0 } = result;
  if (!city) return null;

  const top = city.landmarks[0];

  return (
    <div className="card res">
      <div className="res-header">
        <div>
          <span className="badge">
            {distance < 50
              ? '🎯 At Destination'
              : `🎯 ~${Math.round(distance).toLocaleString()} km away`}
          </span>
          <h2>
            {city.name}, <span style={{ fontWeight: 400, color: 'var(--mut)' }}>{city.country}</span>
          </h2>
        </div>
        <WeatherWidget weather={result.weather} isLoading={isWeatherLoading} />
      </div>

      <HeroImage landmark={top} />

      <div className="star">
        <strong>⭐ Must-See Landmark:</strong> {top.name} – {top.description}
      </div>

      <div className="grid">
        <div className="col-card">
          <h3>🏛️ Key Landmarks</h3>
          <ul>
            {city.landmarks.map((l) => (
              <ItemRow key={l.name} item={l} emoji="🏛️" />
            ))}
          </ul>
        </div>

        <div className="col-card">
          <h3>🍽️ Famous Dining</h3>
          <ul>
            {city.restaurants.map((r) => (
              <ItemRow key={r.name} item={r} emoji="🍽️" />
            ))}
          </ul>
        </div>

        <div className="col-card">
          <h3>✨ Local Experiences</h3>
          <ul>
            {city.activities.map((a) => (
              <li key={a}>• {a}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
