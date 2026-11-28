import { describe, expect, it, vi } from "vitest";

import { createRateLimiter } from "@/server/security/rate-limiter";

describe("RateLimiter", () => {
  it("allows requests up to the configured limit", async () => {
    const increment = vi.fn(async () => 3);
    const limiter = createRateLimiter({ increment }, { now: () => new Date("2026-11-07T12:00:00Z") });

    await expect(limiter.consume("login:127.0.0.1", 5, 60_000)).resolves.toBe(true);
    expect(increment).toHaveBeenCalledWith("login:127.0.0.1", new Date("2026-11-07T12:00:00Z").getTime(), 60_000);
  });

  it("rejects requests above the configured limit", async () => {
    const limiter = createRateLimiter(
      { increment: vi.fn(async () => 6) },
      { now: () => new Date("2026-11-07T12:00:00Z") },
    );

    await expect(limiter.consume("login:127.0.0.1", 5, 60_000)).resolves.toBe(false);
  });
});
