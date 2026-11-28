import "server-only";

import type { Db } from "mongodb";
import { randomUUID } from "node:crypto";

import { COLLECTIONS } from "@/server/database/collections";
import type { RateLimit } from "@/server/domain/rate-limit";

export class MongoRateLimitStore {
  constructor(private readonly db: Db) {}

  async increment(key: string, now: number, windowMs: number) {
    const result = await this.db.collection<RateLimit>(COLLECTIONS.rateLimits).findOneAndUpdate(
      { key },
      [
        {
          $set: {
            count: {
              $cond: [
                { $lt: [{ $ifNull: ["$lastRequest", 0] }, now - windowMs] },
                1,
                { $add: [{ $ifNull: ["$count", 0] }, 1] },
              ],
            },
            id: { $ifNull: ["$id", randomUUID()] },
            key,
            expiresAt: new Date(now + windowMs),
            lastRequest: now,
          },
        },
      ],
      { returnDocument: "after", upsert: true },
    );

    return result?.count ?? 1;
  }
}
