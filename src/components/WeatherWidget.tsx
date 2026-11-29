'use client';

import type { WeatherData } from '@/lib/types';
import { DropIcon, WindIcon } from './icons';

interface Props {
  weather: WeatherData | null | undefined;
  isLoading?: boolean;
}

export default function WeatherWidget({ weather, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="wx" aria-live="polite">
        <span className="chip">Checking live weather…</span>
      </div>
    );
  }

  if (!weather) return null;

  return (
    <div className="wx">
      <span
        className="chip chip-live"
        aria-label={`Current weather: ${weather.temperature}°C, ${weather.condition}`}
      >
        <span className="live-dot" aria-hidden="true" />
        {weather.temperature}°C · {weather.condition}
      </span>
      <span className="chip" title="Relative humidity">
        <DropIcon />
        {weather.humidity}%
      </span>
      <span className="chip" title="Wind speed">
        <WindIcon />
        {weather.windSpeed} km/h
      </span>
    </div>
  );
}
