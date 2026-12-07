import { haversine } from '@/lib/geo';
import type { NearbyPlaces, Place } from '@/lib/types';

export const PLACES_FORMAT_VERSION = 3;

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const USER_AGENT = `Mapventure/0.3 (${
  process.env.MAPVENTURE_CONTACT || 'https://github.com/'
})`;

const LANDMARK_TOURISM = 'attraction|museum|gallery|viewpoint';
const LANDMARK_HISTORIC =
  'monument|castle|memorial|archaeological_site|ruins|fort|palace|city_gate|tower';
const THINGS_LEISURE = 'park|garden|nature_reserve';
const THINGS_TOURISM = 'zoo|theme_park|aquarium';

interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function buildQuery(lat: number, lng: number, radius: number): string {
  const around = `(around:${radius},${lat},${lng})`;
  const wiki = '[~"^(wikipedia|wikidata)$"~"."]';
  return `[out:json][timeout:20];
(
  nwr["name"]["tourism"~"^(${LANDMARK_TOURISM})$"]${around};
  nwr["name"]["historic"~"^(${LANDMARK_HISTORIC})$"]${around};
)->.lm;
nwr.lm${wiki}->.lmn;
.lmn out tags center 50;
(.lm; - .lmn;)->.lmo;
.lmo out tags center 30;
nwr["name"]["amenity"~"^(restaurant|cafe)$"]${around}->.eat;
.eat out tags center 80;
(
  nwr["name"]["leisure"~"^(${THINGS_LEISURE})$"]${around};
  nwr["name"]["tourism"~"^(${THINGS_TOURISM})$"]${around};
  nwr["name"]["natural"="beach"]${around};
)->.do;
.do out tags center 40;`;
}

async function fetchJson<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 8000
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return (await res.json()) as T;
}

async function queryOverpass(query: string): Promise<OsmElement[]> {
  let lastError: unknown;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const data = await fetchJson<{ elements?: OsmElement[] }>(
        endpoint,
        {
          method: 'POST',
          body: new URLSearchParams({ data: query }),
          cache: 'no-store',
        },
        25000
      );
      return data.elements ?? [];
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError ?? new Error('Overpass unavailable');
}

function titleCase(value: string): string {
  const text = value.replace(/_/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const KIND_LABELS: Record<string, string> = {
  attraction: 'Attraction',
  museum: 'Museum',
  gallery: 'Gallery',
  viewpoint: 'Viewpoint',
  zoo: 'Zoo',
  theme_park: 'Theme park',
  aquarium: 'Aquarium',
  cafe: 'Café',
  restaurant: 'Restaurant',
  park: 'Park',
  garden: 'Garden',
  nature_reserve: 'Nature reserve',
  beach: 'Beach',
};

function kindLabel(tags: Record<string, string>): string {
  const key =
    tags.tourism ?? tags.historic ?? tags.amenity ?? tags.leisure ?? tags.natural ?? '';
  return KIND_LABELS[key] ?? (key ? titleCase(key) : 'Place');
}

function describe(tags: Record<string, string>): string {
  const kind = kindLabel(tags);
  if (tags.cuisine) {
    const cuisines = tags.cuisine
      .split(';')
      .slice(0, 2)
      .map(titleCase)
      .join(', ');
    return `${cuisines} · ${kind}`;
  }
  return kind;
}

function dietValue(value: string | undefined): 'yes' | 'only' | undefined {
  return value === 'yes' || value === 'only' ? value : undefined;
}

function parseDiet(tags: Record<string, string>): Place['diet'] {
  const cuisine = (tags.cuisine ?? '').toLowerCase().split(';');
  const vegan = dietValue(tags['diet:vegan']) ?? (cuisine.includes('vegan') ? 'only' : undefined);
  const vegetarian =
    dietValue(tags['diet:vegetarian']) ?? (cuisine.includes('vegetarian') ? 'only' : undefined);
  const halal = dietValue(tags['diet:halal']);
  return vegan || vegetarian || halal ? { vegan, vegetarian, halal } : undefined;
}

function parseWheelchair(tags: Record<string, string>): Place['wheelchair'] {
  return tags.wheelchair === 'yes' || tags.wheelchair === 'limited' ? tags.wheelchair : undefined;
}

function toPlace(
  el: OsmElement,
  origin: { lat: number; lng: number }
): (Place & { distance: number; tags: Record<string, string> }) | null {
  const tags = el.tags;
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (!tags?.name || lat === undefined || lng === undefined) return null;
  return {
    id: `${el.type}/${el.id}`,
    name: tags.name,
    description: describe(tags),
    lat,
    lng,
    hours: tags.opening_hours ? tags.opening_hours.slice(0, 300) : undefined,
    diet: parseDiet(tags),
    wheelchair: parseWheelchair(tags),
    distance: haversine(origin.lat, origin.lng, lat, lng),
    tags,
  };
}

type Candidate = NonNullable<ReturnType<typeof toPlace>>;

function dedupe(items: Candidate[]): Candidate[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.name.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function firstSentence(text: string, max = 140): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  const end = clean.search(/[.!?](\s|$)/);
  let sentence = end > 0 ? clean.slice(0, end + 1) : clean;
  if (sentence.length > max) {
    sentence = sentence.slice(0, max).replace(/\s+\S*$/, '') + '…';
  }
  return sentence;
}

interface WikiSummary {
  type?: string;
  extract?: string;
  thumbnail?: { source: string };
}

async function resolveWikidataTitles(ids: string[]): Promise<Map<string, string>> {
  const titles = new Map<string, string>();
  if (!ids.length) return titles;
  try {
    const params = new URLSearchParams({
      action: 'wbgetentities',
      ids: ids.join('|'),
      props: 'sitelinks',
      sitefilter: 'enwiki',
      format: 'json',
    });
    const data = await fetchJson<{
      entities?: Record<string, { sitelinks?: { enwiki?: { title: string } } }>;
    }>(`https://www.wikidata.org/w/api.php?${params}`, {}, 5000);
    for (const [id, entity] of Object.entries(data.entities ?? {})) {
      const title = entity.sitelinks?.enwiki?.title;
      if (title) titles.set(id, title);
    }
  } catch {
    /* photos are optional */
  }
  return titles;
}

async function fetchSummary(lang: string, title: string): Promise<WikiSummary | null> {
  if (!/^[a-z-]{2,12}$/.test(lang)) return null;
  try {
    const slug = encodeURIComponent(title.replace(/ /g, '_'));
    return await fetchJson<WikiSummary>(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${slug}`,
      {},
      5000
    );
  } catch {
    return null;
  }
}

function parseWikipediaTag(tag: string): { lang: string; title: string } | null {
  const i = tag.indexOf(':');
  if (i < 2) return null;
  return { lang: tag.slice(0, i), title: tag.slice(i + 1) };
}

async function addWikipediaDetails(items: Candidate[]): Promise<Place[]> {
  const wikidataIds = items
    .filter((i) => !i.tags.wikipedia && /^Q\d+$/.test(i.tags.wikidata ?? ''))
    .map((i) => i.tags.wikidata);
  const resolved = await resolveWikidataTitles(wikidataIds);

  return Promise.all(
    items.map(async (item) => {
      const { tags, distance: _distance, ...place } = item;
      void _distance;
      const ref = tags.wikipedia
        ? parseWikipediaTag(tags.wikipedia)
        : resolved.has(tags.wikidata)
          ? { lang: 'en', title: resolved.get(tags.wikidata) as string }
          : null;
      if (!ref) return place;
      const summary = await fetchSummary(ref.lang, ref.title);
      if (!summary || summary.type === 'disambiguation') return place;
      return {
        ...place,
        description: summary.extract
          ? firstSentence(summary.extract)
          : place.description,
        photoUrl: summary.thumbnail?.source,
        photoCredit: summary.thumbnail ? ('Wikipedia' as const) : undefined,
      };
    })
  );
}

function normalise(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function namesMatch(a: string, b: string): 'exact' | 'partial' | null {
  const na = normalise(a);
  const nb = normalise(b);
  if (na.length >= 4 && nb.length >= 4 && (na.includes(nb) || nb.includes(na))) {
    return 'exact';
  }
  const tokensA = new Set(na.split(' ').filter((t) => t.length >= 4));
  return nb.split(' ').some((t) => t.length >= 4 && tokensA.has(t))
    ? 'partial'
    : null;
}

interface GeoPage {
  title: string;
  thumbnail?: { source: string };
  coordinates?: { lat: number; lon: number }[];
}

/**
 * Fills in photos for landmarks that have no Wikipedia link in OpenStreetMap by
 * looking for Wikipedia articles with a picture at the same coordinates. A photo
 * is only attached when the article name matches the place name, so a nearby
 * but unrelated picture is never shown.
 */
async function addNearbyPhotos(
  places: Place[],
  lat: number,
  lng: number,
  radius: number
): Promise<Place[]> {
  if (places.every((p) => p.photoUrl)) return places;
  try {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      generator: 'geosearch',
      ggscoord: `${lat}|${lng}`,
      ggsradius: String(Math.min(radius, 10000)),
      ggslimit: '50',
      prop: 'pageimages|coordinates',
      piprop: 'thumbnail',
      pithumbsize: '320',
    });
    const data = await fetchJson<{ query?: { pages?: Record<string, GeoPage> } }>(
      `https://en.wikipedia.org/w/api.php?${params}`,
      {},
      6000
    );
    const pages = Object.values(data.query?.pages ?? {}).filter(
      (page) => page.thumbnail && page.coordinates?.length
    );

    return places.map((place) => {
      if (place.photoUrl) return place;
      let best: { url: string; score: number } | null = null;
      for (const page of pages) {
        const match = namesMatch(place.name, page.title);
        if (!match) continue;
        const where = page.coordinates?.[0];
        if (!where) continue;
        const metres = haversine(place.lat, place.lng, where.lat, where.lon) * 1000;
        if (match === 'partial' && metres > 200) continue;
        if (match === 'exact' && metres > 1000) continue;
        const score = (match === 'exact' ? 0 : 1000) + metres;
        if (!best || score < best.score) {
          best = { url: (page.thumbnail as { source: string }).source, score };
        }
      }
      return best ? { ...place, photoUrl: best.url } : place;
    });
  } catch {
    return places;
  }
}

const COMMONS_FILE_PATH = 'https://commons.wikimedia.org/wiki/Special:FilePath/';

function commonsFileUrl(fileName: string): string {
  const clean = fileName.replace(/^(File|Image):/i, '').replace(/_/g, ' ').trim();
  return `${COMMONS_FILE_PATH}${encodeURIComponent(clean)}?width=320`;
}

/**
 * Reads a photo that an OpenStreetMap mapper attached to the place itself.
 * Only Wikimedia Commons files are accepted, because other hosts offer no
 * reuse licence and may block hotlinking.
 */
function taggedPhoto(tags: Record<string, string>): string | null {
  const commons = tags.wikimedia_commons?.trim();
  if (commons && /^(File|Image):/i.test(commons)) return commonsFileUrl(commons);

  const image = tags.image?.trim();
  if (!image) return null;
  try {
    const url = new URL(image);
    const path = decodeURIComponent(url.pathname);
    if (url.hostname === 'commons.wikimedia.org') {
      const match = path.match(/\/wiki\/(File:.+)$/i);
      if (match) return commonsFileUrl(match[1]);
    }
    if (url.hostname === 'upload.wikimedia.org') {
      const parts = path.split('/').filter(Boolean);
      const name = parts.includes('thumb')
        ? parts[parts.length - 2]
        : parts[parts.length - 1];
      if (name && /\.(jpe?g|png|webp|gif)$/i.test(name)) return commonsFileUrl(name);
    }
  } catch {
    /* malformed URL */
  }
  return null;
}

function applyTaggedPhotos(
  places: Place[],
  tagsById: Map<string, Record<string, string>>
): Place[] {
  return places.map((place) => {
    const url = taggedPhoto(tagsById.get(place.id) ?? {});
    return url
      ? { ...place, photoUrl: url, photoCredit: 'Wikimedia Commons' as const }
      : place;
  });
}

/**
 * Optional street-level fallback. Enabled only when MAPILLARY_ACCESS_TOKEN is
 * set. It looks for the closest Mapillary image within roughly 45 m of a place.
 * Street imagery shows the surroundings, so it is used only when no better
 * photo exists, and at most `limit` places are looked up per request.
 */
async function addStreetPhotos(places: Place[], limit = 12): Promise<Place[]> {
  const token = process.env.MAPILLARY_ACCESS_TOKEN?.trim();
  if (!token) return places;

  let budget = limit;
  return Promise.all(
    places.map(async (place) => {
      if (place.photoUrl || budget <= 0) return place;
      budget -= 1;
      try {
        const dLat = 0.0004;
        const dLng = dLat / Math.max(0.2, Math.cos((place.lat * Math.PI) / 180));
        const params = new URLSearchParams({
          access_token: token,
          fields: 'id,thumb_256_url,computed_geometry',
          bbox: [
            place.lng - dLng,
            place.lat - dLat,
            place.lng + dLng,
            place.lat + dLat,
          ].join(','),
          limit: '20',
        });
        const data = await fetchJson<{
          data?: {
            thumb_256_url?: string;
            computed_geometry?: { coordinates: [number, number] };
          }[];
        }>(`https://graph.mapillary.com/images?${params}`, {}, 5000);

        let best: { url: string; metres: number } | null = null;
        for (const image of data.data ?? []) {
          const at = image.computed_geometry?.coordinates;
          if (!image.thumb_256_url || !at) continue;
          const metres = haversine(place.lat, place.lng, at[1], at[0]) * 1000;
          if (!best || metres < best.metres) {
            best = { url: image.thumb_256_url, metres };
          }
        }
        return best
          ? { ...place, photoUrl: best.url, photoCredit: 'Mapillary' as const }
          : place;
      } catch {
        return place;
      }
    })
  );
}

export async function getNearbyPlaces(
  lat: number,
  lng: number,
  radius: number
): Promise<NearbyPlaces> {
  const elements = await queryOverpass(buildQuery(lat, lng, radius));
  const origin = { lat, lng };
  const all = elements
    .map((el) => toPlace(el, origin))
    .filter((p): p is Candidate => p !== null);
  const tagsById = new Map(all.map((p) => [p.id, p.tags]));

  const isLandmark = (t: Record<string, string>) =>
    LANDMARK_TOURISM.split('|').includes(t.tourism) ||
    LANDMARK_HISTORIC.split('|').includes(t.historic);
  const isEat = (t: Record<string, string>) =>
    t.amenity === 'restaurant' || t.amenity === 'cafe';

  // "Best" is estimated from open signals, not reviews: places that the
  // community documented well (Wikipedia, Wikidata, heritage listings, photos,
  // opening hours, websites) rank above sparsely mapped ones.
  const hasPhotoTag = (t: Record<string, string>) =>
    Boolean(t.image || t.wikimedia_commons);
  const landmarkScore = (t: Record<string, string>) =>
    (t['whc:inscription_date'] ? 4 : 0) +
    (t.wikipedia ? 3 : 0) +
    (t.wikidata ? 1 : 0) +
    (t.heritage ? 1 : 0) +
    (hasPhotoTag(t) ? 1 : 0);
  const eatScore = (t: Record<string, string>) =>
    (t.wikipedia ? 3 : 0) +
    (t.wikidata ? 2 : 0) +
    (t.cuisine ? 1 : 0) +
    (t.website || t['contact:website'] ? 1 : 0) +
    (t.opening_hours ? 1 : 0) +
    (hasPhotoTag(t) ? 1 : 0);
  const thingScore = (t: Record<string, string>) =>
    (t.wikipedia ? 3 : 0) + (t.wikidata ? 1 : 0) + (hasPhotoTag(t) ? 1 : 0);

  const landmarks = dedupe(
    all
      .filter((p) => isLandmark(p.tags))
      .sort((a, b) => landmarkScore(b.tags) - landmarkScore(a.tags) || a.distance - b.distance)
  ).slice(0, 8);

  const eat = dedupe(
    all
      .filter((p) => isEat(p.tags))
      .sort((a, b) => eatScore(b.tags) - eatScore(a.tags) || a.distance - b.distance)
  ).slice(0, 8);

  const things = dedupe(
    all
      .filter((p) => !isLandmark(p.tags) && !isEat(p.tags))
      .sort((a, b) => thingScore(b.tags) - thingScore(a.tags) || a.distance - b.distance)
  ).slice(0, 6);

  // Photo sources, most specific first: a photo attached to the place in
  // OpenStreetMap, then its Wikipedia article, then a Wikipedia article at the
  // same coordinates, then (optionally) street-level imagery.
  const [lmEnriched, eatEnriched, thingEnriched] = await Promise.all([
    addWikipediaDetails(landmarks),
    addWikipediaDetails(eat),
    addWikipediaDetails(things),
  ]);
  const tagged = [lmEnriched, eatEnriched, thingEnriched].map((list) =>
    applyTaggedPhotos(list, tagsById)
  );

  const withArticles = await addNearbyPhotos(
    [...tagged[0], ...tagged[2]],
    lat,
    lng,
    radius
  );
  const flat = await addStreetPhotos([
    ...withArticles.slice(0, tagged[0].length),
    ...tagged[1],
    ...withArticles.slice(tagged[0].length),
  ]);

  const nLm = tagged[0].length;
  const nEat = tagged[1].length;
  return {
    v: PLACES_FORMAT_VERSION,
    landmarks: flat.slice(0, nLm),
    eat: flat.slice(nLm, nLm + nEat),
    things: flat.slice(nLm + nEat),
  };
}
