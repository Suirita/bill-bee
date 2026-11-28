import "server-only";

import { MongoClient } from "mongodb";

const globalMongo = globalThis as typeof globalThis & {
  billBeeMongoClient?: MongoClient;
  billBeeMongoClientPromise?: Promise<MongoClient>;
};

export function getMongoClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured");

  if (!globalMongo.billBeeMongoClientPromise) {
    const client = new MongoClient(uri);
    const connection = client.connect().catch(async (error: unknown) => {
      if (globalMongo.billBeeMongoClientPromise === connection) {
        delete globalMongo.billBeeMongoClient;
        delete globalMongo.billBeeMongoClientPromise;
      }
      await client.close().catch(() => undefined);
      throw error;
    });

    globalMongo.billBeeMongoClient = client;
    globalMongo.billBeeMongoClientPromise = connection;
  }

  return globalMongo.billBeeMongoClientPromise;
}
