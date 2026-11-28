import "server-only";

import type { Db, MongoClient } from "mongodb";
import { randomUUID } from "node:crypto";

import { COLLECTIONS } from "@/server/database/collections";
import type { Plan, PlanCode } from "@/server/domain/plan";

const globalInitialization = globalThis as typeof globalThis & {
  billBeeDatabaseInitialization?: Promise<void>;
};

const PLAN_SEEDS: Array<Pick<Plan, "Price" | "code" | "featureKeys" | "limits" | "name" | "sortOrder">> = [
  {
    Price: 0,
    code: "starter",
    featureKeys: ["clients", "quotesInvoices", "expenses"],
    limits: { clients: 5, documentsPerMonth: 25, members: 1, storageBytes: 536_870_912 },
    name: "Starter",
    sortOrder: 1,
  },
  {
    Price: 1900,
    code: "studio",
    featureKeys: ["clients", "quotesInvoices", "expenses", "reports"],
    limits: { clients: 100, documentsPerMonth: 500, members: 5, storageBytes: 5_368_709_120 },
    name: "Studio",
    sortOrder: 2,
  },
  {
    Price: 4900,
    code: "business",
    featureKeys: ["clients", "quotesInvoices", "expenses", "teamControls"],
    limits: { clients: null, documentsPerMonth: null, members: 25, storageBytes: 53_687_091_200 },
    name: "Business",
    sortOrder: 3,
  },
];

async function createIndexes(db: Db) {
  await Promise.all([
    db.collection(COLLECTIONS.users).createIndexes([
      { key: { emailNormalized: 1 }, name: "users_email_active_unique", partialFilterExpression: { deletedAt: null }, unique: true },
    ]),
    db.collection(COLLECTIONS.accounts).createIndexes([
      { key: { userId: 1 }, name: "accounts_user_unique", unique: true },
    ]),
    db.collection(COLLECTIONS.sessions).createIndexes([
      { key: { tokenHash: 1 }, name: "sessions_token_unique", unique: true },
      { expireAfterSeconds: 0, key: { expiresAt: 1 }, name: "sessions_expiry_ttl" },
      { key: { userId: 1 }, name: "sessions_user" },
    ]),
    db.collection(COLLECTIONS.verifications).createIndexes([
      { expireAfterSeconds: 0, key: { expiresAt: 1 }, name: "verifications_expiry_ttl" },
      { key: { identifier: 1, purpose: 1 }, name: "verifications_identifier_purpose" },
    ]),
    db.collection(COLLECTIONS.emailOutbox).createIndexes([
      { key: { processedAt: 1, createdAt: 1 }, name: "email_outbox_pending" },
    ]),
    db.collection(COLLECTIONS.organizations).createIndexes([
      { key: { slug: 1 }, name: "organizations_slug_unique", unique: true },
    ]),
    db.collection(COLLECTIONS.members).createIndexes([
      { key: { userId: 1 }, name: "members_user_unique", unique: true },
      { key: { organizationId: 1, userId: 1 }, name: "members_organization_user_unique", unique: true },
      { key: { organizationId: 1, role: 1 }, name: "members_organization_role" },
    ]),
    db.collection(COLLECTIONS.companyProfiles).createIndexes([
      { key: { organizationId: 1 }, name: "company_profiles_organization_unique", unique: true },
      { key: { businessEmailNormalized: 1 }, name: "company_profiles_email_active_unique", partialFilterExpression: { deletedAt: null }, unique: true },
      { key: { countryCode: 1, legalIdNormalized: 1 }, name: "company_profiles_legal_id_active_unique", partialFilterExpression: { deletedAt: null }, unique: true },
      { key: { "onboarding.step": 1, updatedAt: 1 }, name: "company_profiles_onboarding" },
    ]),
    db.collection(COLLECTIONS.plans).createIndexes([
      { key: { code: 1 }, name: "plans_code_unique", unique: true },
      { key: { active: 1, sortOrder: 1 }, name: "plans_active_order" },
    ]),
    db.collection(COLLECTIONS.subscriptions).createIndexes([
      { key: { organizationId: 1, status: 1 }, name: "subscriptions_organization_status" },
      {
        key: { organizationId: 1 },
        name: "subscriptions_active_organization_unique",
        partialFilterExpression: { deletedAt: null, status: { $in: ["TRIALING", "ACTIVE", "PAST_DUE"] } },
        unique: true,
      },
      { key: { "billingProvider.subscriptionId": 1 }, name: "subscriptions_provider_id", sparse: true, unique: true },
    ]),
    db.collection(COLLECTIONS.auditEvents).createIndexes([
      { key: { organizationId: 1, createdAt: -1 }, name: "audit_organization_created" },
      { key: { resourceType: 1, resourceId: 1, createdAt: -1 }, name: "audit_resource_created" },
      { key: { actorUserId: 1, createdAt: -1 }, name: "audit_actor_created" },
      { key: { requestId: 1 }, name: "audit_request" },
    ]),
    db.collection(COLLECTIONS.applicationLogs).createIndexes([
      { key: { createdAt: -1 }, name: "logs_created" },
      { key: { level: 1, createdAt: -1 }, name: "logs_level_created" },
      { key: { requestId: 1 }, name: "logs_request" },
      { expireAfterSeconds: 0, key: { expiresAt: 1 }, name: "logs_expiry_ttl" },
    ]),
    db.collection(COLLECTIONS.rateLimits).createIndexes([
      { key: { key: 1 }, name: "rate_limits_key_unique", unique: true },
      { expireAfterSeconds: 0, key: { expiresAt: 1 }, name: "rate_limits_expiry_ttl" },
    ]),
  ]);
}

async function seedPlans(client: MongoClient, db: Db) {
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const now = new Date();
      for (const seed of PLAN_SEEDS) {
        await db.collection<Plan>(COLLECTIONS.plans).updateOne(
          { code: seed.code as PlanCode },
          {
            $set: { ...seed, active: true, deletedAt: null, updatedAt: now },
            $setOnInsert: { createdAt: now, id: randomUUID() },
          },
          { session, upsert: true },
        );
      }
    });
  } finally {
    await session.endSession();
  }
}

export function initializeDatabase(client: MongoClient, db: Db) {
  if (!globalInitialization.billBeeDatabaseInitialization) {
    const initialization = (async () => {
      await createIndexes(db);
      await seedPlans(client, db);
    })().catch((error: unknown) => {
      if (globalInitialization.billBeeDatabaseInitialization === initialization) {
        delete globalInitialization.billBeeDatabaseInitialization;
      }
      throw error;
    });

    globalInitialization.billBeeDatabaseInitialization = initialization;
  }
  return globalInitialization.billBeeDatabaseInitialization;
}
