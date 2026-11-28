import "server-only";

import type { Db } from "mongodb";

import { COLLECTIONS } from "@/server/database/collections";
import type { EmailOutboxItem } from "@/server/domain/email-outbox-item";

export class MongoEmailOutboxStore {
  constructor(private readonly db: Db) {}

  async findPending(limit: number) {
    return this.db.collection<EmailOutboxItem>(COLLECTIONS.emailOutbox)
      .find({ deletedAt: null, processedAt: null })
      .project<Pick<EmailOutboxItem, "id" | "payload" | "recipient">>({ id: 1, payload: 1, recipient: 1 })
      .sort({ createdAt: 1 })
      .limit(Math.max(1, Math.min(limit, 100)))
      .toArray();
  }

  async markProcessed(id: string, processedAt: Date) {
    await this.db.collection<EmailOutboxItem>(COLLECTIONS.emailOutbox).updateOne(
      { id, processedAt: null },
      { $set: { processedAt, updatedAt: processedAt } },
    );
  }

  async markFailed(id: string, errorCode: string) {
    await this.db.collection<EmailOutboxItem>(COLLECTIONS.emailOutbox).updateOne(
      { id, processedAt: null },
      { $inc: { attempts: 1 }, $set: { lastErrorCode: errorCode, updatedAt: new Date() } },
    );
  }
}
