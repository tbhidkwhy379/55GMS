import { createClient } from "redis";

let redisClient;
let connectPromise;
const memoryCache = new Map();
const MAX_MEMORY_ENTRIES = 1000;

export async function getRedisClient() {
  if (!process.env.REDIS_URL) return null;

  if (!redisClient) {
    redisClient = createClient({ url: process.env.REDIS_URL });
    redisClient.on("error", (error) => {
      console.error("Redis cache client error:", error);
    });
  }

  if (!redisClient.isOpen) {
    connectPromise ||= redisClient.connect().finally(() => {
      connectPromise = null;
    });
    await connectPromise;
  }

  return redisClient;
}

export async function getJsonCache(key) {
  try {
    const client = await getRedisClient();
    if (!client) {
      const entry = memoryCache.get(key);
      if (!entry) return null;
      if (Date.now() > entry.expiresAt) {
        memoryCache.delete(key);
        return null;
      }
      return entry.value;
    }

    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error(`Redis cache read failed for ${key}:`, error);
    return null;
  }
}

export async function setJsonCache(key, value, ttlSeconds) {
  try {
    const client = await getRedisClient();
    if (!client) {
      if (memoryCache.size >= MAX_MEMORY_ENTRIES) {
        const oldest = memoryCache.keys().next().value;
        if (oldest !== undefined) memoryCache.delete(oldest);
      }
      memoryCache.set(key, {
        value,
        expiresAt: Date.now() + ttlSeconds * 1000,
      });
      return true;
    }

    await client.setEx(key, ttlSeconds, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Redis cache write failed for ${key}:`, error);
    return false;
  }
}

export async function deleteCacheKeys(keys) {
  try {
    const client = await getRedisClient();
    if (!client) {
      for (const key of keys) memoryCache.delete(key);
      return true;
    }
    if (keys.length === 0) return false;

    await client.del(keys);
    return true;
  } catch (error) {
    console.error(`Redis cache delete failed for ${keys.join(", ")}:`, error);
    return false;
  }
}
