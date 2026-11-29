import { haversine } from '@/lib/geo';
import type { NearbyPlaces, Place } from '@/lib/types';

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
      };
    })
  );
}

function strip(items: Candidate[]): Place[] {
  return items.map(({ tags: _t, distance: _d, ...place }) => {
    void _t;
    void _d;
    return place;
  });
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

  const isLandmark = (t: Record<string, string>) =>
    LANDMARK_TOURISM.split('|').includes(t.tourism) ||
    LANDMARK_HISTORIC.split('|').includes(t.historic);
  const isEat = (t: Record<string, string>) =>
    t.amenity === 'restaurant' || t.amenity === 'cafe';

  const notability = (t: Record<string, string>) =>
    (t.wikipedia ? 2 : 0) + (t.wikidata ? 1 : 0);
  const eatScore = (t: Record<string, string>) =>
    (t.cuisine ? 1 : 0) + (t.website || t['contact:website'] ? 1 : 0) + (t.wikidata ? 1 : 0);

  const landmarks = dedupe(
    all
      .filter((p) => isLandmark(p.tags))
      .sort(
        (a, b) =>
          notability(b.tags) - notability(a.tags) || a.distance - b.distance
      )
  ).slice(0, 8);

  const eat = dedupe(
    all
      .filter((p) => isEat(p.tags))
      .sort((a, b) => eatScore(b.tags) - eatScore(a.tags) || a.distance - b.distance)
  ).slice(0, 8);

  const things = dedupe(
    all
      .filter((p) => !isLandmark(p.tags) && !isEat(p.tags))
      .sort((a, b) => a.distance - b.distance)
  ).slice(0, 6);

  return {
    landmarks: await addWikipediaDetails(landmarks),
    eat: strip(eat),
    things: strip(things),
  };
}
