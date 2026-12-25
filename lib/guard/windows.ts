// In-memory sliding-window counters. They live inside one server instance,
// so they need no database or paid service. Vercel reuses warm instances for
// bursts of traffic, which is exactly when these counters matter; a slow
// trickle spread over many instances may be undercounted.

export type Limit = { windowMs: number; max: number };

type Bucket = { events: Array<[number, number]>; total: number; lastSeen: number };

export class SlidingWindowCounter {
  private buckets = new Map<string, Bucket>();
  private readonly longestWindowMs: number;

  constructor(
    private readonly limits: readonly Limit[],
    private readonly maxKeys: number,
  ) {
    this.longestWindowMs = Math.max(...limits.map(l => l.windowMs));
  }

  /** Adds a hit of the given weight and returns the first limit exceeded, if any. */
  hit(key: string, weight = 1, now = Date.now()): Limit | null {
    const bucket = this.getBucket(key, now);
    bucket.events.push([now, weight]);
    bucket.total += weight;
    return this.exceeded(bucket, now);
  }

  /** Returns the first limit exceeded without recording a hit. */
  check(key: string, now = Date.now()): Limit | null {
    const bucket = this.buckets.get(key);
    if (!bucket) return null;
    this.trim(bucket, now);
    return this.exceeded(bucket, now);
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }

  get size(): number {
    return this.buckets.size;
  }

  private exceeded(bucket: Bucket, now: number): Limit | null {
    for (const limit of this.limits) {
      const since = now - limit.windowMs;
      let count = 0;
      for (let i = bucket.events.length - 1; i >= 0; i--) {
        const [at, weight] = bucket.events[i];
        if (at <= since) break;
        count += weight;
      }
      if (count > limit.max) return limit;
    }
    return null;
  }

  private getBucket(key: string, now: number): Bucket {
    let bucket = this.buckets.get(key);
    if (bucket) {
      this.trim(bucket, now);
      // Re-insert so Map order tracks recency for eviction.
      this.buckets.delete(key);
    } else {
      bucket = { events: [], total: 0, lastSeen: now };
      if (this.buckets.size >= this.maxKeys) this.evict();
    }
    bucket.lastSeen = now;
    this.buckets.set(key, bucket);
    return bucket;
  }

  private trim(bucket: Bucket, now: number): void {
    const since = now - this.longestWindowMs;
    let drop = 0;
    while (drop < bucket.events.length && bucket.events[drop][0] <= since) {
      bucket.total -= bucket.events[drop][1];
      drop++;
    }
    if (drop) bucket.events.splice(0, drop);
    // Keep memory bounded for extremely busy keys.
    if (bucket.events.length > 20_000) bucket.events.splice(0, bucket.events.length - 20_000);
  }

  private evict(): void {
    // Drop the least recently seen tenth of keys.
    const toDrop = Math.max(1, Math.floor(this.maxKeys / 10));
    let dropped = 0;
    for (const key of this.buckets.keys()) {
      this.buckets.delete(key);
      if (++dropped >= toDrop) break;
    }
  }
}
