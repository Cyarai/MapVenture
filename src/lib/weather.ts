import type { WeatherData } from './types';

/**
 * Maps WMO Weather Interpretation Codes (WW) to condition text and emoji.
 * Source: Open-Meteo WMO code table.
 */
function interpretWmoCode(code: number, isDay: boolean): { condition: string; emoji: string } {
  switch (code) {
    case 0:
      return { condition: 'Clear sky', emoji: isDay ? '☀️' : '🌙' };
    case 1:
      return { condition: 'Mainly clear', emoji: isDay ? '🌤️' : '🌤️' };
    case 2:
      return { condition: 'Partly cloudy', emoji: '⛅' };
    case 3:
      return { condition: 'Overcast', emoji: '☁️' };
    case 45:
    case 48:
      return { condition: 'Foggy', emoji: '🌫️' };
    case 51:
    case 53:
    case 55:
      return { condition: 'Drizzle', emoji: '🌦️' };
    case 56:
    case 57:
      return { condition: 'Freezing drizzle', emoji: '🌧️' };
    case 61:
    case 63:
    case 65:
      return { condition: 'Rain', emoji: '🌧️' };
    case 66:
    case 67:
      return { condition: 'Freezing rain', emoji: '🌧️' };
    case 71:
    case 73:
    case 75:
    case 77:
      return { condition: 'Snowfall', emoji: '❄️' };
    case 80:
    case 81:
    case 82:
      return { condition: 'Rain showers', emoji: '🌦️' };
    case 85:
    case 86:
      return { condition: 'Snow showers', emoji: '🌨️' };
    case 95:
      return { condition: 'Thunderstorm', emoji: '⛈️' };
    case 96:
    case 99:
      return { condition: 'Thunderstorm with hail', emoji: '⛈️' };
    default:
      return { condition: 'Fair', emoji: '🌡️' };
  }
}

/**
 * Fetch real-time weather for given coordinates via Open-Meteo.
 * Open-Meteo is free for non-commercial use, fast, and does not require an API key.
 */
export async function fetchCurrentWeather(lat: number, lng: number): Promise<WeatherData | null> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;

    const data = await res.json();
    const current = data.current;
    if (!current) return null;

    const isDay = current.is_day === 1;
    const { condition, emoji } = interpretWmoCode(current.weather_code, isDay);

    return {
      temperature: Math.round(current.temperature_2m),
      weatherCode: current.weather_code,
      condition,
      emoji,
      windSpeed: Math.round(current.wind_speed_10m),
      humidity: current.relative_humidity_2m,
      isDay,
    };
  } catch {
    return null;
  }
}

