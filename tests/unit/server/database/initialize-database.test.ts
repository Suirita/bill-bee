import type { Db, MongoClient } from "mongodb";
import { beforeEach, describe, expect, it, vi } from "vitest";

const globalInitialization = globalThis as typeof globalThis & {
  billBeeDatabaseInitialization?: Promise<void>;
};

describe("initializeDatabase", () => {
  beforeEach(() => {
    vi.resetModules();
    delete globalInitialization.billBeeDatabaseInitialization;
  });

  it("allows initialization to retry after a transient index failure", async () => {
    const initializationError = new Error("temporary index failure");
    const createIndexes = vi.fn()
      .mockRejectedValueOnce(initializationError)
      .mockResolvedValue(undefined);
    const updateOne = vi.fn().mockResolvedValue(undefined);
    const db = {
      collection: vi.fn(() => ({ createIndexes, updateOne })),
    } as unknown as Db;
    const session = {
      endSession: vi.fn().mockResolvedValue(undefined),
      withTransaction: vi.fn(async (work: () => Promise<void>) => work()),
    };
    const client = {
      startSession: vi.fn(() => session),
    } as unknown as MongoClient;
    const { initializeDatabase } = await import("@/server/database/initialize-database");

    await expect(initializeDatabase(client, db)).rejects.toBe(initializationError);
    await expect(initializeDatabase(client, db)).resolves.toBeUndefined();

    expect(client.startSession).toHaveBeenCalledTimes(1);
    expect(session.endSession).toHaveBeenCalledTimes(1);
  });
});
