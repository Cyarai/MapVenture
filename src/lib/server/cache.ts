interface CacheEntry {
  at: number;
  ttlMs: number;
  value: string;
}

const MAX_MEMORY_ENTRIES = 400;
const memoryStore = new Map<string, CacheEntry>();

function upstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function upstashPipeline(commands: unknown[][]): Promise<Array<{ result?: unknown }> | null> {
  const cfg = upstashConfig();
  if (!cfg) return null;

  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    return (await res.json()) as Array<{ result?: unknown }>;
  } catch {
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const cfg = upstashConfig();
  if (cfg) {
    const out = await upstashPipeline([['GET', key]]);
    const raw = out?.[0]?.result;
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw) as T;
      } catch {
        return null;
      }
    }
    if (out) return null;
  }

  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at >= entry.ttlMs) {
    memoryStore.delete(key);
    return null;
  }
  // Refresh insertion order for simple LRU eviction.
  memoryStore.delete(key);
  memoryStore.set(key, entry);
  return JSON.parse(entry.value) as T;
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  const serialized = JSON.stringify(value);
  const cfg = upstashConfig();
  if (cfg) {
    await upstashPipeline([['SET', key, serialized, 'EX', Math.max(1, Math.round(ttlSeconds))]]);
  }

  if (memoryStore.size >= MAX_MEMORY_ENTRIES) {
    const oldest = memoryStore.keys().next().value;
    if (oldest !== undefined) memoryStore.delete(oldest);
  }
  memoryStore.set(key, {
    at: Date.now(),
    ttlMs: ttlSeconds * 1000,
    value: serialized,
  });
}

export function isRedisConfigured(): boolean {
  return upstashConfig() !== null;
}
