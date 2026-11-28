import { MongoClient } from "mongodb";

import { E2E_DATABASE_NAME } from "./test-environment";

function getMongoUri() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required to run end-to-end tests");
  if (!E2E_DATABASE_NAME.startsWith("bill-bee-e2e")) {
    throw new Error(`Refusing to use unsafe end-to-end database name: ${E2E_DATABASE_NAME}`);
  }
  return uri;
}

async function withDatabase<T>(operation: (client: MongoClient) => Promise<T>) {
  const client = new MongoClient(getMongoUri());
  try {
    await client.connect();
    return await operation(client);
  } finally {
    await client.close();
  }
}

export async function clearE2eData() {
  await withDatabase(async (client) => {
    const database = client.db(E2E_DATABASE_NAME);
    const collections = await database.listCollections({}, { nameOnly: true }).toArray();
    await Promise.all(
      collections
        .filter(({ name }) => name !== "plans")
        .map(({ name }) => database.collection(name).deleteMany({})),
    );
  });
}

export async function dropE2eDatabase() {
  await withDatabase(async (client) => {
    await client.db(E2E_DATABASE_NAME).dropDatabase();
  });
}

type OutboxPayload = {
  challengeId: string;
  code: string;
  purpose: "EMAIL_CONFIRMATION" | "PASSWORD_RESET";
};

export async function findLatestOutboxPayload(recipient: string, purpose: OutboxPayload["purpose"]) {
  return withDatabase(async (client) => {
    const item = await client.db(E2E_DATABASE_NAME).collection<{ payload: OutboxPayload }>("emailOutbox").findOne(
      { "payload.purpose": purpose, recipient },
      { sort: { createdAt: -1 } },
    );
    if (!item) throw new Error(`No ${purpose} outbox item found for ${recipient}`);
    return item.payload;
  });
}

export async function findApplicationLogByRequestId(requestId: string) {
  return withDatabase(async (client) => client
    .db(E2E_DATABASE_NAME)
    .collection("applicationLogs")
    .findOne({ requestId }));
}
