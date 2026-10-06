import { getCached, setCached, buildCacheKey, DEFAULT_TTL_MS } from './cacheService';

const MLB_BASE = 'https://statsapi.mlb.com/api/v1';
const TIMEOUT_MS = 10_000;

// Identical requests in flight share one upstream call (the player page fires
// stats + gamelogs + analysis at once, and analysis needs the same two).
const inflight = new Map<string, Promise<unknown>>();

export async function fetchFromMlb<T>(
  path: string,
  params?: Record<string, string>,
  ttlMs: number = DEFAULT_TTL_MS
): Promise<T> {
  const key = buildCacheKey(path, params);
  const cached = getCached<T>(key);
  if (cached) return cached;

  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const task = (async () => {
    const url = new URL(`${MLB_BASE}${path}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Basevolytics/1.0 (educational project)',
        },
      });

      if (!res.ok) {
        throw new Error(`MLB API ${res.status}: ${res.statusText} (${url.toString()})`);
      }

      const data = (await res.json()) as T;
      setCached(key, data, ttlMs);
      return data;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('MLB API request timed out after 10 seconds');
      }
      throw err;
    } finally {
      clearTimeout(timer);
      inflight.delete(key);
    }
  })();

  inflight.set(key, task);
  return task;
}
