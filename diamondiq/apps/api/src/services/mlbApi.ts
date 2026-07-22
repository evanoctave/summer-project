import { getCached, setCached, buildCacheKey } from './cacheService';

const MLB_BASE = 'https://statsapi.mlb.com/api/v1';
const TIMEOUT_MS = 10_000;

export async function fetchFromMlb<T>(
  path: string,
  params?: Record<string, string>
): Promise<T> {
  const key = buildCacheKey(path, params);
  const cached = getCached<T>(key);
  if (cached) return cached;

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
    setCached(key, data);
    return data;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('MLB API request timed out after 10 seconds');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
