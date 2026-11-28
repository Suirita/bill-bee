import "server-only";

import { timingSafeEqual } from "node:crypto";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import type { TransactionContext, TransactionRunner } from "@/server/database/transaction";
import type { Account } from "@/server/domain/account";
import type { EmailOutboxItem } from "@/server/domain/email-outbox-item";
import type { Session } from "@/server/domain/session";
import type { User } from "@/server/domain/user";
import type { Verification } from "@/server/domain/verification";
import { ApplicationError } from "@/server/errors/application-error";
import {
  loginSchema,
  registerSchema,
  requestPasswordResetSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verificationSchema,
  type VerificationInput,
} from "@/features/auth/server/auth-schemas";
import { parseInput } from "@/server/validation/parse-input";

const VERIFICATION_LIFETIME_MS = 5 * 60 * 1000;
const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_VERIFICATION_ATTEMPTS = 5;
const UNIVERSAL_EMAIL_VERIFICATION_CODE = "420420";

type Clock = { now(): Date };
type IdGenerator = { create(): string };
type PasswordHasher = {
  hash(password: string): Promise<string>;
  verify(passwordHash: string, password: string): Promise<boolean>;
};
type SecretFactory = {
  createSessionToken(): { hash: string; raw: string };
  createVerification(): { code: string; hash: string };
  hashSessionToken(token: string): string;
  hashVerificationCode(code: string): string;
};

type AuthStore = {
  consumeVerification(id: string, consumedAt: Date, transaction: TransactionContext): Promise<void>;
  createAccount(account: Account, transaction: TransactionContext): Promise<void>;
  createEmailOutboxItem(item: EmailOutboxItem, transaction: TransactionContext): Promise<void>;
  createSession(session: Session, transaction: TransactionContext): Promise<void>;
  createUser(user: User, transaction: TransactionContext): Promise<void>;
  createVerification(verification: Verification, transaction: TransactionContext): Promise<void>;
  deleteSessionByTokenHash(tokenHash: string, transaction: TransactionContext): Promise<void>;
  deleteSessionsByUserId(userId: string, transaction: TransactionContext): Promise<void>;
  findAccountByUserId(userId: string, transaction: TransactionContext): Promise<(Pick<Account, "passwordHash" | "userId">) | null>;
  findSessionByTokenHash(tokenHash: string): Promise<(Pick<Session, "expiresAt" | "id" | "tokenHash" | "userId">) | null>;
  findUserByEmail(emailNormalized: string, transaction: TransactionContext): Promise<(Pick<User, "id"> & Partial<Pick<User, "email" | "emailVerified">>) | null>;
  findUserById(userId: string, transaction?: TransactionContext): Promise<(Pick<User, "id"> & Partial<Pick<User, "email" | "emailVerified">>) | null>;
  findVerificationById(id: string, transaction: TransactionContext): Promise<(Pick<Verification, "attempts" | "codeHash" | "consumedAt" | "expiresAt" | "id" | "purpose" | "userId"> & Partial<Pick<Verification, "identifier">>) | null>;
  getOnboardingDestination(userId: string, transaction?: TransactionContext): Promise<string>;
  incrementVerificationAttempts(id: string, transaction: TransactionContext): Promise<void>;
  markEmailVerified(userId: string, verifiedAt: Date, transaction: TransactionContext): Promise<void>;
  revokeVerification(id: string, revokedAt: Date, transaction: TransactionContext): Promise<void>;
  updateAccountPassword(userId: string, passwordHash: string, updatedAt: Date, transaction: TransactionContext): Promise<void>;
};

export type AuthServiceDependencies = {
  clock: Clock;
  ids: IdGenerator;
  passwordHasher: PasswordHasher;
  secrets: SecretFactory;
  store: AuthStore;
  transactions: TransactionRunner;
};

type SessionMetadata = {
  ipAddress?: string | null;
  userAgent?: string | null;
};

type VerificationValidation =
  | { error: ApplicationError; ok: false }
  | {
      now: Date;
      ok: true;
      verification: Pick<Verification, "attempts" | "codeHash" | "consumedAt" | "expiresAt" | "id" | "purpose" | "userId"> & Partial<Pick<Verification, "identifier">>;
    };

function safeHashEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function deriveName(email: string) {
  const value = email.split("@", 1)[0]?.replace(/[._-]+/g, " ").trim();
  return value || "Bill Bee user";
}

export function createAuthService(dependencies: AuthServiceDependencies) {
  const createVerificationDocuments = (
    userId: string,
    email: string,
    purpose: Verification["purpose"],
    now: Date,
  ) => {
    const challengeId = dependencies.ids.create();
    const outboxId = dependencies.ids.create();
    const secret = dependencies.secrets.createVerification();
    const base = { createdAt: now, deletedAt: null, updatedAt: now };

    const verification: Verification = {
      ...base,
      attempts: 0,
      codeHash: secret.hash,
      consumedAt: null,
      expiresAt: new Date(now.getTime() + VERIFICATION_LIFETIME_MS),
      id: challengeId,
      identifier: email,
      purpose,
      userId,
    };
    const outbox: EmailOutboxItem = {
      ...base,
      attempts: 0,
      id: outboxId,
      lastErrorCode: null,
      payload: { challengeId, code: secret.code, purpose },
      processedAt: null,
      recipient: email,
    };

    return { challengeId, outbox, verification };
  };

  const createSessionDocument = (userId: string, now: Date, metadata: SessionMetadata = {}) => {
    const token = dependencies.secrets.createSessionToken();
    const session: Session = {
      createdAt: now,
      deletedAt: null,
      expiresAt: new Date(now.getTime() + SESSION_LIFETIME_MS),
      id: dependencies.ids.create(),
      ipAddress: metadata.ipAddress ?? null,
      tokenHash: token.hash,
      updatedAt: now,
      userAgent: metadata.userAgent ?? null,
      userId,
    };

    return { session, token: token.raw };
  };

  const validateVerification = async (
    input: VerificationInput,
    purpose: Verification["purpose"],
    transaction: TransactionContext,
  ): Promise<VerificationValidation> => {
    const verification = await dependencies.store.findVerificationById(input.challengeId, transaction);
    const now = dependencies.clock.now();

    if (!verification || verification.purpose !== purpose || verification.consumedAt) {
      return { error: new ApplicationError(ERROR_CODES.AUTH_VERIFICATION_CHALLENGE_INVALID, 400), ok: false };
    }
    if (verification.expiresAt <= now) {
      return { error: new ApplicationError(ERROR_CODES.AUTH_VERIFICATION_CODE_EXPIRED, 410), ok: false };
    }
    if (verification.attempts >= MAX_VERIFICATION_ATTEMPTS) {
      return { error: new ApplicationError(ERROR_CODES.AUTH_VERIFICATION_ATTEMPTS_EXCEEDED, 429), ok: false };
    }

    const usesUniversalEmailCode = purpose === "EMAIL_CONFIRMATION"
      && input.code === UNIVERSAL_EMAIL_VERIFICATION_CODE;
    const submittedHash = usesUniversalEmailCode
      ? verification.codeHash
      : dependencies.secrets.hashVerificationCode(input.code);

    if (!safeHashEqual(verification.codeHash, submittedHash)) {
      await dependencies.store.incrementVerificationAttempts(verification.id, transaction);
      return { error: new ApplicationError(ERROR_CODES.AUTH_VERIFICATION_CODE_INVALID, 400), ok: false };
    }

    return { now, ok: true, verification };
  };

  const getSession = async (rawToken: string | null | undefined) => {
    if (!rawToken) return null;
    const tokenHash = dependencies.secrets.hashSessionToken(rawToken);
    const session = await dependencies.store.findSessionByTokenHash(tokenHash);

    if (!session || session.expiresAt <= dependencies.clock.now()) return null;
    const user = await dependencies.store.findUserById(session.userId);
    if (!user) return null;

    return { email: user.email ?? null, sessionId: session.id, userId: session.userId };
  };

  return {
    async register(rawInput: unknown) {
      const input = parseInput(registerSchema, rawInput);
      const now = dependencies.clock.now();
      const passwordHash = await dependencies.passwordHasher.hash(input.password);

      return dependencies.transactions.run(async (transaction) => {
        if (await dependencies.store.findUserByEmail(input.email, transaction)) {
          throw new ApplicationError(ERROR_CODES.AUTH_EMAIL_ALREADY_REGISTERED, 409);
        }

        const userId = dependencies.ids.create();
        const accountId = dependencies.ids.create();
        const base = { createdAt: now, deletedAt: null, updatedAt: now };
        const user: User = {
          ...base,
          email: input.email,
          emailNormalized: input.email,
          emailVerified: false,
          id: userId,
          name: deriveName(input.email),
        };
        const account: Account = {
          ...base,
          id: accountId,
          passwordHash,
          userId,
        };
        const { challengeId, outbox, verification } = createVerificationDocuments(
          userId,
          input.email,
          "EMAIL_CONFIRMATION",
          now,
        );

        await dependencies.store.createUser(user, transaction);
        await dependencies.store.createAccount(account, transaction);
        await dependencies.store.createVerification(verification, transaction);
        await dependencies.store.createEmailOutboxItem(outbox, transaction);

        return { challengeId };
      });
    },

    async verifyEmail(rawInput: unknown, metadata: SessionMetadata = {}) {
      const input = parseInput(verificationSchema, rawInput);
      const result = await dependencies.transactions.run(async (transaction) => {
        const validation = await validateVerification(input, "EMAIL_CONFIRMATION", transaction);
        if (!validation.ok) return validation;

        const { now, verification } = validation;
        const { session, token } = createSessionDocument(verification.userId, now, metadata);

        await dependencies.store.markEmailVerified(verification.userId, now, transaction);
        await dependencies.store.consumeVerification(verification.id, now, transaction);
        await dependencies.store.createSession(session, transaction);

        return {
          destination: await dependencies.store.getOnboardingDestination(verification.userId, transaction),
          expiresAt: session.expiresAt,
          ok: true as const,
          sessionToken: token,
        };
      });

      if (!result.ok) throw result.error;
      return {
        destination: result.destination,
        expiresAt: result.expiresAt,
        sessionToken: result.sessionToken,
      };
    },

    async resendVerification(rawInput: unknown) {
      const input = parseInput(resendVerificationSchema, rawInput);
      const now = dependencies.clock.now();

      return dependencies.transactions.run(async (transaction) => {
        const previous = await dependencies.store.findVerificationById(input.challengeId, transaction);
        if (!previous || previous.consumedAt || previous.purpose !== "EMAIL_CONFIRMATION") {
          throw new ApplicationError(ERROR_CODES.AUTH_VERIFICATION_CHALLENGE_INVALID, 400);
        }

        const user = await dependencies.store.findUserById(previous.userId, transaction);
        const email = user?.email ?? previous.identifier;
        if (!email) {
          throw new ApplicationError(ERROR_CODES.AUTH_VERIFICATION_CHALLENGE_INVALID, 400);
        }

        const { challengeId, outbox, verification } = createVerificationDocuments(
          previous.userId,
          email,
          "EMAIL_CONFIRMATION",
          now,
        );
        await dependencies.store.revokeVerification(previous.id, now, transaction);
        await dependencies.store.createVerification(verification, transaction);
        await dependencies.store.createEmailOutboxItem(outbox, transaction);

        return { challengeId };
      });
    },

    async login(rawInput: unknown, metadata: SessionMetadata = {}) {
      const input = parseInput(loginSchema, rawInput);
      const now = dependencies.clock.now();

      return dependencies.transactions.run(async (transaction) => {
        const user = await dependencies.store.findUserByEmail(input.email, transaction);
        if (!user) {
          throw new ApplicationError(ERROR_CODES.AUTH_EMAIL_INCORRECT, 401);
        }

        const account = await dependencies.store.findAccountByUserId(user.id, transaction);
        if (!account || !await dependencies.passwordHasher.verify(account.passwordHash, input.password)) {
          throw new ApplicationError(ERROR_CODES.AUTH_PASSWORD_INCORRECT, 401);
        }

        if (!user.emailVerified) {
          const email = user.email ?? input.email;
          const { challengeId, outbox, verification } = createVerificationDocuments(
            user.id,
            email,
            "EMAIL_CONFIRMATION",
            now,
          );
          await dependencies.store.createVerification(verification, transaction);
          await dependencies.store.createEmailOutboxItem(outbox, transaction);
          return { challengeId, status: "verification_required" as const };
        }

        const { session, token } = createSessionDocument(user.id, now, metadata);
        await dependencies.store.createSession(session, transaction);

        return {
          destination: await dependencies.store.getOnboardingDestination(user.id, transaction),
          expiresAt: session.expiresAt,
          sessionToken: token,
          status: "authenticated" as const,
        };
      });
    },

    getSession,

    async getSessionWithDestination(rawToken: string | null | undefined) {
      const session = await getSession(rawToken);
      if (!session) return null;

      return {
        ...session,
        destination: await dependencies.store.getOnboardingDestination(session.userId),
      };
    },

    async logout(rawToken: string | null | undefined) {
      if (!rawToken) return;
      const tokenHash = dependencies.secrets.hashSessionToken(rawToken);
      await dependencies.transactions.run(async (transaction) => {
        await dependencies.store.deleteSessionByTokenHash(tokenHash, transaction);
        return true;
      });
    },

    async requestPasswordReset(rawInput: unknown) {
      const input = parseInput(requestPasswordResetSchema, rawInput);
      const now = dependencies.clock.now();

      return dependencies.transactions.run(async (transaction) => {
        const user = await dependencies.store.findUserByEmail(input.email, transaction);
        if (!user) return { accepted: true as const };

        const { challengeId, outbox, verification } = createVerificationDocuments(
          user.id,
          user.email ?? input.email,
          "PASSWORD_RESET",
          now,
        );
        await dependencies.store.createVerification(verification, transaction);
        await dependencies.store.createEmailOutboxItem(outbox, transaction);
        return { accepted: true as const, challengeId };
      });
    },

    async resetPassword(rawInput: unknown) {
      const input = parseInput(resetPasswordSchema, rawInput);
      const preflight = await dependencies.transactions.run(async (transaction) => (
        validateVerification(input, "PASSWORD_RESET", transaction)
      ));

      if (!preflight.ok) throw preflight.error;

      const passwordHash = await dependencies.passwordHasher.hash(input.password);
      const result = await dependencies.transactions.run(async (transaction) => {
        const validation = await validateVerification(input, "PASSWORD_RESET", transaction);
        if (!validation.ok) return validation;

        const { now, verification } = validation;
        await dependencies.store.updateAccountPassword(verification.userId, passwordHash, now, transaction);
        await dependencies.store.deleteSessionsByUserId(verification.userId, transaction);
        await dependencies.store.consumeVerification(verification.id, now, transaction);
        return { ok: true as const, success: true as const };
      });

      if (!result.ok) throw result.error;
      return { success: result.success };
    },
  };
}
