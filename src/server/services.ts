import "server-only";

import { randomUUID } from "node:crypto";

import { createAuthService } from "@/features/auth/server/auth-service";
import { getDatabaseConnection } from "@/server/database/database";
import { MongoRateLimitStore } from "@/server/database/mongo-rate-limit-store";
import { MongoStore } from "@/server/database/mongo-store";
import { MongoTransactionRunner } from "@/server/database/transaction-runner";
import { createOnboardingService } from "@/features/onboarding/server/onboarding-service";
import { hashPassword, verifyPassword } from "@/server/security/password";
import { createRateLimiter } from "@/server/security/rate-limiter";
import { createOpaqueToken, createVerificationCode, hashOpaqueToken, hashVerificationCode } from "@/server/security/tokens";

export async function getServices() {
  const { client, db } = await getDatabaseConnection();
  const store = new MongoStore(db);
  const transactions = new MongoTransactionRunner(client);
  const clock = { now: () => new Date() };
  const verificationSecret = process.env.AUTH_VERIFICATION_SECRET;

  if (!verificationSecret || verificationSecret.length < 32) {
    throw new Error("AUTH_VERIFICATION_SECRET must contain at least 32 characters");
  }

  const auth = createAuthService({
    clock,
    ids: { create: randomUUID },
    passwordHasher: { hash: hashPassword, verify: verifyPassword },
    secrets: {
      createSessionToken: () => {
        const raw = createOpaqueToken();
        return { hash: hashOpaqueToken(raw), raw };
      },
      createVerification: () => {
        const code = createVerificationCode();
        return { code, hash: hashVerificationCode(code, verificationSecret) };
      },
      hashSessionToken: hashOpaqueToken,
      hashVerificationCode: (code) => hashVerificationCode(code, verificationSecret),
    },
    store,
    transactions,
  });
  const onboarding = createOnboardingService({ clock, ids: { create: randomUUID }, store, transactions });
  const rateLimiter = createRateLimiter(new MongoRateLimitStore(db), clock);

  return { auth, onboarding, rateLimiter };
}
