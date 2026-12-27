/**
 * Bounded in-memory sliding-window rate limiter.
 *
 * NOTE: Single-instance best-effort protection (state resets on restart and is
 * not shared across horizontally scaled instances). Upgrade to Redis/Upstash
 * if running multiple production replicas.
 */

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface SlidingWindowOptions {
  /** Maximum requests allowed within `windowMs`. */
  max: number;
  /** Sliding window duration in milliseconds. */
  windowMs: number;
  /** Optional clock override for deterministic tests. */
  now?: number;
}

interface Bucket {
  timestamps: number[];
  lastSeen: number;
}

const MAX_KEYS = 10_000;
const buckets = new Map<string, Bucket>();

function pruneBuckets(now: number, windowMs: number): void {
  const cutoff = now - windowMs;
  for (const [key, bucket] of buckets) {
    if (bucket.lastSeen <= cutoff) {
      buckets.delete(key);
    }
  }
  // Hard cap to avoid unbounded memory growth under randomized-key floods.
  if (buckets.size >= MAX_KEYS) {
    const excess = buckets.size - MAX_KEYS + 1;
    let removed = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function checkRateLimit(key: string, options: SlidingWindowOptions): RateLimitResult {
  const now = options.now ?? Date.now();
  const windowMs = Math.max(1000, options.windowMs);
  const max = Math.max(1, Math.floor(options.max));
  const cutoff = now - windowMs;

  let bucket = buckets.get(key);
  if (!bucket) {
    if (buckets.size >= MAX_KEYS) {
      pruneBuckets(now, windowMs);
    }
    bucket = { timestamps: [], lastSeen: now };
    buckets.set(key, bucket);
  } else {
    // Re-insert to keep rough insertion-order LRU for eviction.
    buckets.delete(key);
    buckets.set(key, bucket);
  }

  // Drop timestamps outside the active sliding window.
  let firstValid = 0;
  while (firstValid < bucket.timestamps.length && bucket.timestamps[firstValid]! <= cutoff) {
    firstValid += 1;
  }
  if (firstValid > 0) {
    bucket.timestamps = bucket.timestamps.slice(firstValid);
  }
  bucket.lastSeen = now;

  if (bucket.timestamps.length >= max) {
    const oldest = bucket.timestamps[0]!;
    const retryAfterMs = Math.max(0, oldest + windowMs - now);
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  bucket.timestamps.push(now);
  return {
    ok: true,
    remaining: Math.max(0, max - bucket.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function extractClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export function resetRateLimitsForTest(): void {
  buckets.clear();
}
