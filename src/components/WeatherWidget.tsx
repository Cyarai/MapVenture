'use client';

import type { WeatherData } from '@/lib/types';

interface Props {
  weather: WeatherData | null | undefined;
  isLoading?: boolean;
}

export default function WeatherWidget({ weather, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="weather-card" aria-live="polite">
        <span className="weather-emoji" aria-hidden="true">⏱️</span>
        <div className="weather-temp-group">
          <span className="weather-temp">Loading…</span>
          <span className="weather-condition">Checking live weather</span>
        </div>
      </div>
    );
  }

  if (!weather) return null;

  return (
    <div
      className="weather-card"
      aria-label={`Current weather: ${weather.temperature}°C, ${weather.condition}`}
    >
      <span className="weather-emoji" aria-hidden="true">
        {weather.emoji}
      </span>
      <div className="weather-temp-group">
        <span className="weather-temp">{weather.temperature}°C</span>
        <span className="weather-condition">{weather.condition}</span>
      </div>
      <div className="weather-details">
        <span title="Relative Humidity">💧 {weather.humidity}%</span>
        <span title="Wind Speed">💨 {weather.windSpeed} km/h</span>
        <span className="weather-live-tag">
          <span className="weather-pulse" aria-hidden="true"></span>
          Live
        </span>
      </div>
    </div>
  );
}
