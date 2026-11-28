import { describe, expect, it, vi } from "vitest";

import { createEmailOutboxDispatcher } from "@/server/email/email-outbox-dispatcher";

describe("EmailOutboxDispatcher", () => {
  it("marks an outbox item processed only after delivery succeeds", async () => {
    const item = {
      id: "outbox-1",
      payload: { challengeId: "challenge-1", code: "123456", purpose: "EMAIL_CONFIRMATION" as const },
      recipient: "person@example.com",
    };
    const store = {
      findPending: vi.fn(async () => [item]),
      markFailed: vi.fn(async () => undefined),
      markProcessed: vi.fn(async () => undefined),
    };
    const sender = { send: vi.fn(async () => undefined) };
    const now = new Date("2026-11-07T12:00:00Z");
    const dispatcher = createEmailOutboxDispatcher(store, sender, { now: () => now });

    await expect(dispatcher.dispatch(10)).resolves.toEqual({ failed: 0, processed: 1 });
    expect(sender.send).toHaveBeenCalledWith(item);
    expect(store.markProcessed).toHaveBeenCalledWith("outbox-1", now);
    expect(store.markFailed).not.toHaveBeenCalled();
  });

  it("records a delivery code and leaves failed mail available for retry", async () => {
    const item = {
      id: "outbox-1",
      payload: { challengeId: "challenge-1", code: "123456", purpose: "PASSWORD_RESET" as const },
      recipient: "person@example.com",
    };
    const store = {
      findPending: vi.fn(async () => [item]),
      markFailed: vi.fn(async () => undefined),
      markProcessed: vi.fn(async () => undefined),
    };
    const sender = { send: vi.fn(async () => { throw new Error("provider unavailable"); }) };
    const dispatcher = createEmailOutboxDispatcher(store, sender, { now: () => new Date() });

    await expect(dispatcher.dispatch(10)).resolves.toEqual({ failed: 1, processed: 0 });
    expect(store.markFailed).toHaveBeenCalledWith("outbox-1", "EMAIL_DELIVERY_FAILED");
    expect(store.markProcessed).not.toHaveBeenCalled();
  });
});
