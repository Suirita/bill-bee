import { expect, test, type APIRequestContext, type APIResponse } from "@playwright/test";

import { findApplicationLogByRequestId, findLatestOutboxPayload } from "./database";
import { E2E_EMAIL_DISPATCH_SECRET } from "./test-environment";

async function expectStatus(response: APIResponse, status: number) {
  expect(response.status(), await response.text()).toBe(status);
  return response.json() as Promise<{
    code?: string;
    data?: Record<string, unknown>;
    status?: number;
    title?: string;
    type?: string;
  }>;
}

async function post(request: APIRequestContext, path: string, data?: unknown) {
  return request.post(path, { data });
}

test.describe("API routes", () => {
  test("returns stable validation and authentication errors from every protected adapter", async ({ request }) => {
    const malformedJson = await request.post("/api/auth/login", {
      data: "{",
      headers: { "content-type": "application/json" },
    });
    const malformedPayload = await expectStatus(malformedJson, 400);
    expect(malformedJson.headers()["content-type"]).toBe("application/problem+json");
    expect(malformedPayload).toEqual({
      code: "VALIDATION_INVALID_INPUT",
      status: 400,
      title: "Bad Request",
      type: "about:blank",
    });
    const requestId = malformedJson.headers()["x-request-id"];
    expect(requestId).toEqual(expect.any(String));
    expect(await findApplicationLogByRequestId(requestId)).toMatchObject({
      context: {
        code: "VALIDATION_INVALID_INPUT",
        method: "POST",
        pathname: "/api/auth/login",
        status: 400,
      },
      level: "WARN",
      requestId,
      service: "web",
    });

    const invalidAuthRoutes = [
      "/api/auth/register",
      "/api/auth/login",
      "/api/auth/password-reset/request",
      "/api/auth/password-reset/confirm",
      "/api/auth/resend-verification",
      "/api/auth/verify-email",
    ];

    for (const path of invalidAuthRoutes) {
      const payload = await expectStatus(await post(request, path, {}), 400);
      expect(payload.code, path).toBe("VALIDATION_INVALID_INPUT");
    }

    const sessionPayload = await expectStatus(await request.get("/api/auth/session"), 401);
    expect(sessionPayload.code).toBe("AUTH_UNAUTHENTICATED");

    for (const path of ["/api/onboarding/company", "/api/onboarding/profile", "/api/onboarding/plan"]) {
      const payload = await expectStatus(await post(request, path, {}), 401);
      expect(payload.code, path).toBe("AUTH_UNAUTHENTICATED");
    }

    const outboxPayload = await expectStatus(await post(request, "/api/internal/email-outbox"), 401);
    expect(outboxPayload.code).toBe("AUTH_UNAUTHENTICATED");
  });

  test("supports the complete auth, onboarding, email-outbox, and session lifecycle", async ({ request }) => {
    const unique = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const email = `api-${unique}@example.com`;
    const password = "Correct1!";
    const replacementPassword = "Replacement2!";

    const unknownEmailLogin = await expectStatus(await post(request, "/api/auth/login", {
      email: `missing-${unique}@example.com`,
      password: "wrong",
    }), 401);
    expect(unknownEmailLogin.code).toBe("AUTH_EMAIL_INCORRECT");

    const registration = await expectStatus(await post(request, "/api/auth/register", { email, password }), 201);
    const challengeId = registration.data?.challengeId;
    expect(challengeId).toEqual(expect.any(String));

    const verification = await expectStatus(await post(request, "/api/auth/verify-email", {
      challengeId,
      code: "420420",
    }), 200);
    expect(verification.data?.destination).toBe("/kyb");

    const session = await expectStatus(await request.get("/api/auth/session"), 200);
    expect(session.data?.email).toBe(email);

    const company = await expectStatus(await post(request, "/api/onboarding/company", {
      address: "1 API Test Street, Casablanca",
      businessEmail: `company-${unique}@example.com`,
      countryCode: "MA",
      legalId: `API-${unique}`,
      name: `API Company ${unique}`,
    }), 200);
    expect(company.data?.destination).toBe("/kyb?step=profile");

    const profile = await expectStatus(await post(request, "/api/onboarding/profile", {
      sector: null,
      sizeClass: null,
      telephoneE164: null,
    }), 200);
    expect(profile.data?.destination).toBe("/plans");

    const plan = await expectStatus(await post(request, "/api/onboarding/plan", { planCode: "starter" }), 200);
    expect(plan.data?.destination).toBe("/dashboard");

    await expectStatus(await post(request, "/api/auth/logout"), 200);
    await expectStatus(await request.get("/api/auth/session"), 401);

    const login = await expectStatus(await post(request, "/api/auth/login", { email, password }), 200);
    expect(login.data).toMatchObject({ destination: "/dashboard", status: "authenticated" });

    const resetRequest = await expectStatus(await post(request, "/api/auth/password-reset/request", { email }), 200);
    expect(resetRequest.data?.accepted).toBe(true);
    const resetPayload = await findLatestOutboxPayload(email, "PASSWORD_RESET");

    const reset = await expectStatus(await post(request, "/api/auth/password-reset/confirm", {
      challengeId: resetPayload.challengeId,
      code: resetPayload.code,
      password: replacementPassword,
    }), 200);
    expect(reset.data?.success).toBe(true);

    const oldPasswordLogin = await expectStatus(await post(request, "/api/auth/login", { email, password }), 401);
    expect(oldPasswordLogin.code).toBe("AUTH_PASSWORD_INCORRECT");
    await expectStatus(await post(request, "/api/auth/login", { email, password: replacementPassword }), 200);

    const secondEmail = `resend-${unique}@example.com`;
    const secondRegistration = await expectStatus(await post(request, "/api/auth/register", {
      email: secondEmail,
      password,
    }), 201);
    const resent = await expectStatus(await post(request, "/api/auth/resend-verification", {
      challengeId: secondRegistration.data?.challengeId,
    }), 200);
    expect(resent.data?.challengeId).toEqual(expect.any(String));
    expect(resent.data?.challengeId).not.toBe(secondRegistration.data?.challengeId);

    await expectStatus(await post(request, "/api/auth/verify-email", {
      challengeId: resent.data?.challengeId,
      code: "420420",
    }), 200);

    const dispatch = await request.post("/api/internal/email-outbox", {
      headers: { authorization: `Bearer ${E2E_EMAIL_DISPATCH_SECRET}` },
    });
    const dispatchPayload = await expectStatus(dispatch, 200);
    expect(dispatchPayload.data).toEqual({
      failed: expect.any(Number),
      processed: expect.any(Number),
    });
  });
});
