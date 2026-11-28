import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import {
  createAuthService,
  type AuthServiceDependencies,
} from "@/features/auth/server/auth-service";

const now = new Date("2026-11-07T12:00:00.000Z");
const tx = {};
const challengeId = "c0a80121-1f39-4e78-b85c-12d25ac3f411";

function createDependencies(): AuthServiceDependencies {
  let id = 0;

  return {
    clock: { now: () => now },
    ids: { create: () => `id-${++id}` },
    passwordHasher: {
      hash: vi.fn(async () => "password-hash"),
      verify: vi.fn(async (hash, password) => hash === "password-hash" && password === "Correct1!"),
    },
    secrets: {
      createSessionToken: vi.fn(() => ({ hash: "session-hash", raw: "session-raw" })),
      createVerification: vi.fn(() => ({ code: "123456", hash: "code-hash" })),
      hashSessionToken: vi.fn(() => "session-hash"),
      hashVerificationCode: vi.fn((code) => (code === "123456" ? "code-hash" : "wrong-hash")),
    },
    store: {
      consumeVerification: vi.fn(async () => undefined),
      createAccount: vi.fn(async () => undefined),
      createEmailOutboxItem: vi.fn(async () => undefined),
      createSession: vi.fn(async () => undefined),
      createUser: vi.fn(async () => undefined),
      createVerification: vi.fn(async () => undefined),
      deleteSessionByTokenHash: vi.fn(async () => undefined),
      deleteSessionsByUserId: vi.fn(async () => undefined),
      findAccountByUserId: vi.fn(async () => null),
      findSessionByTokenHash: vi.fn(async () => null),
      findUserByEmail: vi.fn(async () => null),
      findUserById: vi.fn(async () => null),
      findVerificationById: vi.fn(async () => null),
      getOnboardingDestination: vi.fn(async () => "/kyb"),
      incrementVerificationAttempts: vi.fn(async () => undefined),
      markEmailVerified: vi.fn(async () => undefined),
      revokeVerification: vi.fn(async () => undefined),
      updateAccountPassword: vi.fn(async () => undefined),
    },
    transactions: { run: vi.fn(async (work) => work(tx)) },
  };
}

describe("AuthService", () => {
  let dependencies: AuthServiceDependencies;

  beforeEach(() => {
    dependencies = createDependencies();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("registers the user, password, verification, and email outbox atomically", async () => {
    const service = createAuthService(dependencies);

    const result = await service.register({ email: " PERSON@Example.com ", password: "Correct1!" });

    expect(result).toEqual({ challengeId: "id-3" });
    expect(dependencies.store.createUser).toHaveBeenCalledWith(expect.objectContaining({ emailNormalized: "person@example.com" }), tx);
    expect(dependencies.store.createAccount).toHaveBeenCalledWith(expect.objectContaining({ passwordHash: "password-hash" }), tx);
    expect(dependencies.store.createVerification).toHaveBeenCalledWith(expect.objectContaining({ codeHash: "code-hash" }), tx);
    expect(dependencies.store.createEmailOutboxItem).toHaveBeenCalledWith(expect.objectContaining({ recipient: "person@example.com" }), tx);
  });

  it("rejects duplicate registration with one public error code", async () => {
    dependencies.store.findUserByEmail = vi.fn(async () => ({ id: "existing-user" }));
    const service = createAuthService(dependencies);

    await expect(service.register({ email: "person@example.com", password: "Correct1!" }))
      .rejects.toMatchObject({ code: ERROR_CODES.AUTH_EMAIL_ALREADY_REGISTERED });
    expect(dependencies.store.createUser).not.toHaveBeenCalled();
  });

  it("persists a failed verification attempt without running success writes", async () => {
    dependencies.store.findVerificationById = vi.fn(async () => ({
      attempts: 0,
      codeHash: "code-hash",
      consumedAt: null,
      expiresAt: new Date(now.getTime() + 60_000),
      id: challengeId,
      purpose: "EMAIL_CONFIRMATION" as const,
      userId: "user-1",
    }));
    const service = createAuthService(dependencies);

    await expect(service.verifyEmail({ challengeId, code: "000000" }))
      .rejects.toMatchObject({ code: ERROR_CODES.AUTH_VERIFICATION_CODE_INVALID });
    expect(dependencies.store.incrementVerificationAttempts).toHaveBeenCalledWith(challengeId, tx);
    expect(dependencies.store.markEmailVerified).not.toHaveBeenCalled();
    expect(dependencies.store.createSession).not.toHaveBeenCalled();
  });

  it("verifies email, consumes the code, and creates a session atomically", async () => {
    dependencies.store.findVerificationById = vi.fn(async () => ({
      attempts: 0,
      codeHash: "code-hash",
      consumedAt: null,
      expiresAt: new Date(now.getTime() + 60_000),
      id: challengeId,
      purpose: "EMAIL_CONFIRMATION" as const,
      userId: "user-1",
    }));
    const service = createAuthService(dependencies);

    const result = await service.verifyEmail({ challengeId, code: "123456" });

    expect(result).toMatchObject({ destination: "/kyb", sessionToken: "session-raw" });
    expect(dependencies.store.markEmailVerified).toHaveBeenCalledWith("user-1", now, tx);
    expect(dependencies.store.consumeVerification).toHaveBeenCalledWith(challengeId, now, tx);
    expect(dependencies.store.createSession).toHaveBeenCalledWith(expect.objectContaining({ tokenHash: "session-hash" }), tx);
  });

  it("accepts 420420 for every valid email-confirmation challenge in every environment", async () => {
    vi.stubEnv("NODE_ENV", "production");
    dependencies.store.findVerificationById = vi.fn(async () => ({
      attempts: 0,
      codeHash: "account-specific-code-hash",
      consumedAt: null,
      expiresAt: new Date(now.getTime() + 60_000),
      id: challengeId,
      purpose: "EMAIL_CONFIRMATION" as const,
      userId: "user-1",
    }));
    const service = createAuthService(dependencies);

    await expect(service.verifyEmail({ challengeId, code: "420420" }))
      .resolves.toMatchObject({ destination: "/kyb", sessionToken: "session-raw" });
    expect(dependencies.store.markEmailVerified).toHaveBeenCalledWith("user-1", now, tx);
    expect(dependencies.store.incrementVerificationAttempts).not.toHaveBeenCalled();
  });

  it("does not use the universal confirmation code for password resets", async () => {
    dependencies.store.findVerificationById = vi.fn(async () => ({
      attempts: 0,
      codeHash: "account-specific-code-hash",
      consumedAt: null,
      expiresAt: new Date(now.getTime() + 60_000),
      id: challengeId,
      purpose: "PASSWORD_RESET" as const,
      userId: "user-1",
    }));
    const service = createAuthService(dependencies);

    await expect(service.resetPassword({
      challengeId,
      code: "420420",
      password: "NewCorrect1!",
    })).rejects.toMatchObject({ code: ERROR_CODES.AUTH_VERIFICATION_CODE_INVALID });
    expect(dependencies.store.updateAccountPassword).not.toHaveBeenCalled();
    expect(dependencies.passwordHasher.hash).not.toHaveBeenCalled();
  });

  it("rotates the verification challenge on resend", async () => {
    dependencies.store.findVerificationById = vi.fn(async () => ({
      attempts: 1,
      codeHash: "old-hash",
      consumedAt: null,
      expiresAt: new Date(now.getTime() + 60_000),
      id: challengeId,
      identifier: "person@example.com",
      purpose: "EMAIL_CONFIRMATION" as const,
      userId: "user-1",
    }));
    dependencies.store.findUserById = vi.fn(async () => ({ email: "person@example.com", id: "user-1" }));
    const service = createAuthService(dependencies);

    const result = await service.resendVerification({ challengeId });

    expect(result.challengeId).toBe("id-1");
    expect(dependencies.store.revokeVerification).toHaveBeenCalledWith(challengeId, now, tx);
    expect(dependencies.store.createVerification).toHaveBeenCalled();
    expect(dependencies.store.createEmailOutboxItem).toHaveBeenCalled();
  });

  it("returns the email error when the login email is unknown", async () => {
    const service = createAuthService(dependencies);

    await expect(service.login({ email: "missing@example.com", password: "wrong" }))
      .rejects.toMatchObject({ code: ERROR_CODES.AUTH_EMAIL_INCORRECT });
  });

  it("returns the password error when the login password is wrong", async () => {
    dependencies.store.findUserByEmail = vi.fn(async () => ({
      emailVerified: true,
      id: "user-1",
    }));
    dependencies.store.findAccountByUserId = vi.fn(async () => ({
      passwordHash: "password-hash",
      userId: "user-1",
    }));
    const service = createAuthService(dependencies);

    await expect(service.login({ email: "person@example.com", password: "wrong" }))
      .rejects.toMatchObject({ code: ERROR_CODES.AUTH_PASSWORD_INCORRECT });
  });

  it("creates a database session and derives the destination on login", async () => {
    dependencies.store.findUserByEmail = vi.fn(async () => ({
      emailVerified: true,
      id: "user-1",
    }));
    dependencies.store.findAccountByUserId = vi.fn(async () => ({
      passwordHash: "password-hash",
      userId: "user-1",
    }));
    dependencies.store.getOnboardingDestination = vi.fn(async () => "/plans");
    const service = createAuthService(dependencies);

    const result = await service.login({ email: "person@example.com", password: "Correct1!" });

    expect(result).toMatchObject({ destination: "/plans", sessionToken: "session-raw", status: "authenticated" });
    expect(dependencies.store.createSession).toHaveBeenCalled();
  });

  it("returns a fresh verification challenge instead of a session for an unverified user", async () => {
    dependencies.store.findUserByEmail = vi.fn(async () => ({
      email: "person@example.com",
      emailVerified: false,
      id: "user-1",
    }));
    dependencies.store.findAccountByUserId = vi.fn(async () => ({ passwordHash: "password-hash", userId: "user-1" }));
    const service = createAuthService(dependencies);

    const result = await service.login({ email: "person@example.com", password: "Correct1!" });

    expect(result).toEqual({ challengeId: "id-1", status: "verification_required" });
    expect(dependencies.store.createSession).not.toHaveBeenCalled();
  });

  it("resolves an active session from the hashed cookie token", async () => {
    dependencies.store.findSessionByTokenHash = vi.fn(async () => ({
      expiresAt: new Date(now.getTime() + 60_000),
      id: "session-1",
      tokenHash: "session-hash",
      userId: "user-1",
    }));
    dependencies.store.findUserById = vi.fn(async () => ({ email: "person@example.com", id: "user-1" }));
    const service = createAuthService(dependencies);

    await expect(service.getSession("session-raw")).resolves.toMatchObject({ userId: "user-1" });
  });

  it("resolves the onboarding destination for route guards", async () => {
    dependencies.store.findSessionByTokenHash = vi.fn(async () => ({
      expiresAt: new Date(now.getTime() + 60_000),
      id: "session-1",
      tokenHash: "session-hash",
      userId: "user-1",
    }));
    dependencies.store.findUserById = vi.fn(async () => ({ email: "person@example.com", id: "user-1" }));
    dependencies.store.getOnboardingDestination = vi.fn(async () => "/plans");
    const service = createAuthService(dependencies);

    await expect(service.getSessionWithDestination("session-raw")).resolves.toMatchObject({
      destination: "/plans",
      userId: "user-1",
    });
    expect(dependencies.store.getOnboardingDestination).toHaveBeenCalledWith("user-1");
  });

  it("deletes the current session on logout", async () => {
    const service = createAuthService(dependencies);

    await service.logout("session-raw");

    expect(dependencies.store.deleteSessionByTokenHash).toHaveBeenCalledWith("session-hash", tx);
  });

  it("creates a password-reset challenge while keeping unknown emails indistinguishable", async () => {
    dependencies.store.findUserByEmail = vi.fn(async () => ({ email: "person@example.com", id: "user-1" }));
    const service = createAuthService(dependencies);

    const result = await service.requestPasswordReset({ email: "person@example.com" });

    expect(result).toMatchObject({ accepted: true, challengeId: "id-1" });
    expect(dependencies.store.createVerification).toHaveBeenCalledWith(expect.objectContaining({ purpose: "PASSWORD_RESET" }), tx);
    expect(dependencies.store.createEmailOutboxItem).toHaveBeenCalled();

    dependencies.store.findUserByEmail = vi.fn(async () => null);
    await expect(service.requestPasswordReset({ email: "missing@example.com" })).resolves.toEqual({ accepted: true });
  });

  it("replaces the password and revokes every session in one transaction", async () => {
    dependencies.store.findVerificationById = vi.fn(async () => ({
      attempts: 0,
      codeHash: "code-hash",
      consumedAt: null,
      expiresAt: new Date(now.getTime() + 60_000),
      id: challengeId,
      purpose: "PASSWORD_RESET" as const,
      userId: "user-1",
    }));
    const service = createAuthService(dependencies);

    await service.resetPassword({ challengeId, code: "123456", password: "NewCorrect1!" });

    expect(dependencies.transactions.run).toHaveBeenCalledTimes(2);
    expect(dependencies.passwordHasher.hash).toHaveBeenCalledWith("NewCorrect1!");
    expect(dependencies.store.updateAccountPassword).toHaveBeenCalledWith("user-1", "password-hash", now, tx);
    expect(dependencies.store.deleteSessionsByUserId).toHaveBeenCalledWith("user-1", tx);
    expect(dependencies.store.consumeVerification).toHaveBeenCalledWith(challengeId, now, tx);
  });
});
