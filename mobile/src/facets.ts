import { getOpenStatus } from './openingHours';
import type { NearbyPlaces, Place, PlaceCategory } from './types';

export type Facet = 'open' | 'vegetarian' | 'vegan' | 'halal' | 'wheelchair';

export const FACET_LABELS: Record<Facet, string> = {
  open: 'Open now',
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
  halal: 'Halal',
  wheelchair: 'Wheelchair access',
};

/** Which filters make sense for each kind of place. */
export const FACETS_BY_CATEGORY: Record<PlaceCategory, Facet[]> = {
  landmarks: ['open', 'wheelchair'],
  eat: ['open', 'vegetarian', 'vegan', 'halal', 'wheelchair'],
  things: ['open', 'wheelchair'],
};

export function matchesFacet(place: Place, facet: Facet, utcOffsetSeconds?: number | null): boolean {
  switch (facet) {
    case 'open':
      return getOpenStatus(place.hours, utcOffsetSeconds).state === 'open';
    case 'wheelchair':
      return place.wheelchair === 'yes';
    default:
      return Boolean(place.diet?.[facet]);
  }
}

/** Keeps places that match every selected filter that applies to their category. */
export function filterByFacets(
  places: Place[],
  category: PlaceCategory,
  facets: ReadonlySet<Facet>,
  utcOffsetSeconds?: number | null
): Place[] {
  const active = FACETS_BY_CATEGORY[category].filter((f) => facets.has(f));
  if (active.length === 0) return places;
  return places.filter((p) => active.every((f) => matchesFacet(p, f, utcOffsetSeconds)));
}

export function filterNearby(
  places: NearbyPlaces | null,
  facets: ReadonlySet<Facet>,
  utcOffsetSeconds?: number | null
): NearbyPlaces | null {
  if (!places || facets.size === 0) return places;
  return {
    ...places,
    landmarks: filterByFacets(places.landmarks, 'landmarks', facets, utcOffsetSeconds),
    eat: filterByFacets(places.eat, 'eat', facets, utcOffsetSeconds),
    things: filterByFacets(places.things, 'things', facets, utcOffsetSeconds),
  };
}

/** Short text badges shown on a row. Information is only shown when it is positive. */
export function facetBadges(place: Pick<Place, 'diet' | 'wheelchair'>): string[] {
  const out: string[] = [];
  if (place.diet?.vegan) out.push(place.diet.vegan === 'only' ? 'Vegan only' : 'Vegan options');
  if (place.diet?.vegetarian && !place.diet.vegan) {
    out.push(place.diet.vegetarian === 'only' ? 'Vegetarian only' : 'Vegetarian options');
  }
  if (place.diet?.halal) out.push('Halal');
  if (place.wheelchair === 'yes') out.push('Wheelchair accessible');
  if (place.wheelchair === 'limited') out.push('Partly accessible');
  return out;
}
