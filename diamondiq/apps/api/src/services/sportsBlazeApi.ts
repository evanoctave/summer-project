import { getCached, setCached, buildCacheKey } from './cacheService';
import type { SportsBlazeSchedule } from '../types/sportsBlaze';

const TIMEOUT_MS = 10_000;

export async function fetchMlbSchedule(season: string): Promise<SportsBlazeSchedule> {
  const key = buildCacheKey('/schedule/mlb', { season });
  const cached = getCached<SportsBlazeSchedule>(key);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`https://cache.sportsblaze.com/schedule/mlb/${season}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      throw new Error(`SportsBlaze API ${res.status}: ${res.statusText}`);
    }

    const data = (await res.json()) as SportsBlazeSchedule;
    setCached(key, data);
    return data;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('SportsBlaze API request timed out after 10 seconds');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
