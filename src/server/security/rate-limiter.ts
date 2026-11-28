import "server-only";

type RateLimitStore = {
  increment(key: string, now: number, windowMs: number): Promise<number>;
};

type Clock = { now(): Date };

export function createRateLimiter(store: RateLimitStore, clock: Clock) {
  return {
    async consume(key: string, limit: number, windowMs: number) {
      const count = await store.increment(key, clock.now().getTime(), windowMs);
      return count <= limit;
    },
  };
}
