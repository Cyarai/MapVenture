import type { NextRequest } from 'next/server';

const memoryHits = new Map<string, { count: number; resetAt: number }>();

function upstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'local'
  );
}

export async function checkRateLimit(
  bucket: string,
  ip: string,
  limit: number,
  windowSeconds: number
): Promise<{ limited: boolean; remaining: number }> {
  const key = `rl:${bucket}:${ip}`;
  const cfg = upstashConfig();

  if (cfg) {
    try {
      const res = await fetch(`${cfg.url}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', key],
          ['EXPIRE', key, windowSeconds, 'NX'],
        ]),
        cache: 'no-store',
        signal: AbortSignal.timeout(2000),
      });
      if (res.ok) {
        const out = (await res.json()) as Array<{ result?: number }>;
        const count = Number(out?.[0]?.result ?? 1);
        return {
          limited: count > limit,
          remaining: Math.max(0, limit - count),
        };
      }
    } catch {
      /* Fall back to in-memory limiter if Redis is momentarily unreachable. */
    }
  }

  const now = Date.now();
  if (memoryHits.size > 1000) {
    memoryHits.forEach((v, k) => {
      if (v.resetAt <= now) memoryHits.delete(k);
    });
  }

  const entry = memoryHits.get(key);
  if (!entry || entry.resetAt <= now) {
    memoryHits.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { limited: false, remaining: limit - 1 };
  }

  entry.count += 1;
  return {
    limited: entry.count > limit,
    remaining: Math.max(0, limit - entry.count),
  };
}
