import { createHash } from "node:crypto";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const TTL_MS = 60 * 60 * 1000;
const MAX_ENTRIES = 500;

const store = new Map<string, CacheEntry<unknown>>();

export function buildCacheKey(input: {
  ingredients: string[];
  region?: string;
  cuisinePreference?: string;
  filters?: Record<string, unknown>;
}): string {
  const sortedIngredients = [...input.ingredients].sort();
  const payload = JSON.stringify({
    ingredients: sortedIngredients,
    region: input.region ?? null,
    cuisinePreference: input.cuisinePreference ?? null,
    filters: input.filters ?? null,
  });
  return createHash("md5").update(payload).digest("hex");
}

export function cacheGet<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    store.delete(key);
    return null;
  }
  return entry.value as T;
}

export function cacheSet<T>(key: string, value: T): void {
  if (store.size >= MAX_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) store.delete(oldestKey);
  }
  store.set(key, { value, expiresAt: Date.now() + TTL_MS });
}
