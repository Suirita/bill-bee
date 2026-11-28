import { beforeEach, describe, expect, it, vi } from "vitest";

const mongo = vi.hoisted(() => ({
  close: vi.fn(),
  connect: vi.fn(),
  constructor: vi.fn(),
}));

vi.mock("mongodb", () => ({
  MongoClient: class {
    constructor(uri: string) {
      mongo.constructor(uri);
    }

    close() {
      return mongo.close();
    }

    connect() {
      return mongo.connect();
    }
  },
}));

const globalMongo = globalThis as typeof globalThis & {
  billBeeMongoClient?: unknown;
  billBeeMongoClientPromise?: Promise<unknown>;
};

describe("getMongoClient", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("MONGODB_URI", "mongodb://database.test:27017");
    mongo.close.mockReset().mockResolvedValue(undefined);
    mongo.connect.mockReset();
    mongo.constructor.mockReset();
    delete globalMongo.billBeeMongoClient;
    delete globalMongo.billBeeMongoClientPromise;
  });

  it("retries with a fresh client after an initial connection failure", async () => {
    const connectionError = new Error("temporary connection failure");
    mongo.connect.mockRejectedValueOnce(connectionError).mockResolvedValueOnce({ connected: true });
    const { getMongoClient } = await import("@/server/database/mongo-client");

    await expect(getMongoClient()).rejects.toBe(connectionError);
    await expect(getMongoClient()).resolves.toEqual({ connected: true });

    expect(mongo.constructor).toHaveBeenCalledTimes(2);
    expect(mongo.close).toHaveBeenCalledTimes(1);
  });
});
