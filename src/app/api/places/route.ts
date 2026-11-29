import { NextRequest, NextResponse } from 'next/server';
import { getNearbyPlaces } from '@/lib/server/places';
import type { NearbyPlaces } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GRID = 0.005;
const DEFAULT_RADIUS = 2000;
const MIN_RADIUS = 500;
const MAX_RADIUS = 5000;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60 * 1000;

// In-memory stores are per server instance. A shared store (Redis) is planned
// for the scalability phase.
const cache = new Map<string, { at: number; data: NearbyPlaces }>();
const hits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 1000) {
    hits.forEach((v, k) => {
      if (v.resetAt <= now) hits.delete(k);
    });
  }
  const entry = hits.get(ip);
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

export async function GET(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: 'Too many requests. Try again in a minute.' },
      { status: 429 }
    );
  }

  const params = req.nextUrl.searchParams;
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  const radiusParam = Number(params.get('radius') ?? DEFAULT_RADIUS);

  if (
    !params.get('lat') ||
    !params.get('lng') ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return NextResponse.json({ error: 'Invalid lat or lng.' }, { status: 400 });
  }

  const radius = Math.min(
    MAX_RADIUS,
    Math.max(MIN_RADIUS, Number.isFinite(radiusParam) ? Math.round(radiusParam) : DEFAULT_RADIUS)
  );
  const cLat = Math.round(lat / GRID) * GRID;
  const cLng = Math.round(lng / GRID) * GRID;
  const key = `${cLat.toFixed(3)},${cLng.toFixed(3)},${radius}`;

  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return NextResponse.json(hit.data, {
      headers: { 'Cache-Control': 'public, max-age=300', 'X-Cache': 'HIT' },
    });
  }

  try {
    const data = await getNearbyPlaces(
      Number(cLat.toFixed(3)),
      Number(cLng.toFixed(3)),
      radius
    );
    if (cache.size >= CACHE_MAX_ENTRIES) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, { at: Date.now(), data });
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, max-age=300', 'X-Cache': 'MISS' },
    });
  } catch {
    return NextResponse.json(
      { error: 'Place data is temporarily unavailable.' },
      { status: 502 }
    );
  }
}
