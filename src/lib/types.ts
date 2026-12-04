export interface Landmark {
  name: string;
  description: string;
  photoUrl?: string;
}

export interface City {
  name: string;
  country: string;
  lat: number;
  lng: number;
  landmarks: Landmark[];
  restaurants: Landmark[];
  activities: string[];
}

export interface WeatherData {
  temperature: number;
  weatherCode: number;
  condition: string;
  windSpeed: number;
  humidity: number;
  isDay: boolean;
}

export interface Snap {
  id: string;
  cityName: string;
  placeName: string;
  caption: string;
  timestamp: number;
  dataUrl: string;
  lat?: number;
  lng?: number;
  locationSource?: 'device' | 'pin';
}

export interface SearchResult {
  type: 'city' | 'distant' | 'not-found';
  city?: City;
  distance?: number;
  nearest?: Array<{ city: City; distance: number }>;
  label?: string;
  placeLabel?: string;
  placeSub?: string;
  weather?: WeatherData | null;
}

export type PlaceCategory = 'landmarks' | 'eat' | 'things';

export type PhotoCredit = 'Wikipedia' | 'Wikimedia Commons' | 'Mapillary';

export interface Place {
  id: string;
  name: string;
  description: string;
  photoUrl?: string;
  photoCredit?: PhotoCredit;
  lat: number;
  lng: number;
}

export interface SelectedPlace {
  category: PlaceCategory;
  place: Place;
}

export interface NearbyPlaces {
  /** Response format version, used to discard stale cached guides. */
  v?: number;
  landmarks: Place[];
  eat: Place[];
  things: Place[];
}

export type PlacesStatus = 'idle' | 'loading' | 'ready' | 'error';
