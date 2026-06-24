import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = 'sportmate_cache_';
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export const cacheGet = async <T>(key: string): Promise<T | null> => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (Date.now() - entry.timestamp > CACHE_TTL) {
      await AsyncStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
};

export const cacheSet = async <T>(key: string, data: T): Promise<void> => {
  try {
    const entry: CacheEntry<T> = {data, timestamp: Date.now()};
    await AsyncStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // silently fail
  }
};

export const cacheInvalidate = async (key: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(CACHE_PREFIX + key);
  } catch {
    // silently fail
  }
};

export const cacheClearAll = async (): Promise<void> => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(k => k.startsWith(CACHE_PREFIX));
    for (const key of cacheKeys) {
      await AsyncStorage.removeItem(key);
    }
  } catch {
    // silently fail
  }
};
