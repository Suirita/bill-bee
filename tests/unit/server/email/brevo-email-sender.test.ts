import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BrevoEmailSender } from "@/server/email/brevo-email-sender";

const originalEnvironment = { ...process.env };

describe("BrevoEmailSender", () => {
  beforeEach(() => {
    process.env = {
      ...originalEnvironment,
      APP_URL: "https://bill-bee.example",
      BREVO_API_KEY: "brevo-test-key",
      BREVO_SENDER_EMAIL: "auth@bill-bee.example",
      BREVO_SENDER_NAME: "Bill Bee",
    };
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    process.env = { ...originalEnvironment };
    vi.restoreAllMocks();
  });

  it("sends verification emails through the Brevo transactional API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 201 }));
    const sender = new BrevoEmailSender();

    await sender.send({
      payload: { challengeId: "challenge/1", code: "123456", purpose: "EMAIL_CONFIRMATION" },
      recipient: "person@example.com",
    });

    expect(fetchMock).toHaveBeenCalledWith("https://api.brevo.com/v3/smtp/email", {
      body: JSON.stringify({
        sender: { email: "auth@bill-bee.example", name: "Bill Bee" },
        subject: "Confirm your Bill Bee email",
        textContent: "Your Bill Bee code is 123456. It expires in five minutes. Continue at https://bill-bee.example/verify?challenge=challenge%2F1",
        to: [{ email: "person@example.com" }],
      }),
      headers: {
        accept: "application/json",
        "api-key": "brevo-test-key",
        "content-type": "application/json",
      },
      method: "POST",
    });
  });

  it("keeps the local email preview when Brevo is not configured", async () => {
    delete process.env.BREVO_API_KEY;
    delete process.env.BREVO_SENDER_EMAIL;
    vi.stubEnv("NODE_ENV", "development");
    const fetchMock = vi.spyOn(globalThis, "fetch");
    const consoleMock = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const sender = new BrevoEmailSender();

    await expect(sender.send({
      payload: { challengeId: "challenge-1", code: "654321", purpose: "PASSWORD_RESET" },
      recipient: "person@example.com",
    })).resolves.toBeUndefined();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(consoleMock).toHaveBeenCalledWith("[Bill Bee email preview] PASSWORD_RESET for person@example.com: 654321");
  });

  it("rejects failed Brevo requests so the outbox can retry them", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 400 }));
    const sender = new BrevoEmailSender();

    await expect(sender.send({
      payload: { challengeId: "challenge-1", code: "654321", purpose: "PASSWORD_RESET" },
      recipient: "person@example.com",
    })).rejects.toThrow("Email provider rejected the request");
  });
});
