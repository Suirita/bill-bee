import "server-only";

import type { MongoClient } from "mongodb";

import type { TransactionContext, TransactionRunner } from "@/server/database/transaction";

type MongoClientLike = Pick<MongoClient, "startSession">;

export class MongoTransactionRunner implements TransactionRunner {
  constructor(private readonly client: MongoClientLike) {}

  async run<T>(work: (transaction: TransactionContext) => Promise<T>) {
    const session = this.client.startSession();

    try {
      const result = await session.withTransaction(async () => {
        const value = await work(session);
        if (value === undefined) throw new Error("MongoDB transaction completed without a result");
        return value;
      });

      if (result === null) throw new Error("MongoDB transaction aborted without a result");
      return result;
    } finally {
      await session.endSession();
    }
  }
}
