import type { WeatherData } from './types';

function interpretWmoCode(code: number, isDay: boolean): { condition: string } {
  switch (code) {
    case 0:
      return { condition: 'Clear sky' };
    case 1:
      return { condition: 'Mainly clear' };
    case 2:
      return { condition: 'Partly cloudy' };
    case 3:
      return { condition: 'Overcast' };
    case 45:
    case 48:
      return { condition: 'Foggy' };
    case 51:
    case 53:
    case 55:
      return { condition: 'Drizzle' };
    case 56:
    case 57:
      return { condition: 'Freezing drizzle' };
    case 61:
    case 63:
    case 65:
      return { condition: 'Rain' };
    case 66:
    case 67:
      return { condition: 'Freezing rain' };
    case 71:
    case 73:
    case 75:
    case 77:
      return { condition: 'Snowfall' };
    case 80:
    case 81:
    case 82:
      return { condition: 'Rain showers' };
    case 85:
    case 86:
      return { condition: 'Snow showers' };
    case 95:
      return { condition: 'Thunderstorm' };
    case 96:
    case 99:
      return { condition: 'Thunderstorm with hail' };
    default:
      return { condition: 'Fair' };
  }
}

export async function fetchCurrentWeather(lat: number, lng: number): Promise<WeatherData | null> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day&timezone=auto`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;

    const data = await res.json();
    const current = data.current;
    if (!current) return null;

    const isDay = current.is_day === 1;
    const { condition } = interpretWmoCode(current.weather_code, isDay);

    return {
      temperature: Math.round(current.temperature_2m),
      weatherCode: current.weather_code,
      condition,
      windSpeed: Math.round(current.wind_speed_10m),
      humidity: current.relative_humidity_2m,
      isDay,
      utcOffsetSeconds: typeof data.utc_offset_seconds === 'number' ? data.utc_offset_seconds : undefined,
    };
  } catch {
    return null;
  }
}
