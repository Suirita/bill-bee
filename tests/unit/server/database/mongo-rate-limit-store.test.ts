import type { Db } from "mongodb";
import { describe, expect, it, vi } from "vitest";

import { MongoRateLimitStore } from "@/server/database/mongo-rate-limit-store";

describe("MongoRateLimitStore", () => {
  it("refreshes the TTL whenever a rate-limit key is consumed", async () => {
    const findOneAndUpdate = vi.fn().mockResolvedValue({ count: 1 });
    const db = {
      collection: vi.fn(() => ({ findOneAndUpdate })),
    } as unknown as Db;
    const store = new MongoRateLimitStore(db);
    const now = new Date("2026-11-07T12:00:00Z").getTime();

    await expect(store.increment("login:192.0.2.1", now, 60_000)).resolves.toBe(1);

    const updatePipeline = findOneAndUpdate.mock.calls[0]?.[1];
    expect(updatePipeline).toEqual([
      {
        $set: expect.objectContaining({
          expiresAt: new Date(now + 60_000),
          key: "login:192.0.2.1",
          lastRequest: now,
        }),
      },
    ]);
  });
});
