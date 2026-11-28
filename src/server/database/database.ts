import "server-only";

import { getMongoClient } from "@/server/database/mongo-client";
import { initializeDatabase } from "@/server/database/initialize-database";

export async function getDatabaseConnection() {
  const client = await getMongoClient();
  const databaseName = process.env.MONGODB_DB ?? "bill-bee";
  const db = client.db(databaseName);
  await initializeDatabase(client, db);
  return { client, db };
}
