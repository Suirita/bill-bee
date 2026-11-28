import { beforeEach, describe, expect, it, vi } from "vitest";

const insertOne = vi.hoisted(() => vi.fn(async () => undefined));
const collection = vi.hoisted(() => vi.fn(() => ({ insertOne })));

vi.mock("@/server/database/database", () => ({
  getDatabaseConnection: vi.fn(async () => ({ db: { collection } })),
}));

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { COLLECTIONS } from "@/server/database/collections";
import { ApplicationError } from "@/server/errors/application-error";
import {
  createApiErrorLog,
  getApiRequestId,
  logApiError,
} from "@/server/logging/application-logger";

describe("application logger", () => {
  beforeEach(() => {
    collection.mockClear();
    insertOne.mockClear();
  });

  it("creates a retained warning log for an expected API error", () => {
    const now = new Date("2026-11-14T12:00:00.000Z");
    const error = new ApplicationError(ERROR_CODES.AUTH_UNAUTHENTICATED, 401);
    const request = new Request("https://bill-bee.test/api/auth/session?token=secret", {
      headers: { "x-request-id": "request-123" },
    });

    const log = createApiErrorLog({
      details: { code: error.code, status: error.status },
      error,
      request,
      requestId: getApiRequestId(request),
    }, now);

    expect(log).toMatchObject({
      context: {
        code: ERROR_CODES.AUTH_UNAUTHENTICATED,
        method: "GET",
        pathname: "/api/auth/session",
        status: 401,
      },
      createdAt: now,
      error: {
        message: ERROR_CODES.AUTH_UNAUTHENTICATED,
        name: "ApplicationError",
      },
      level: "WARN",
      message: `API request failed: ${ERROR_CODES.AUTH_UNAUTHENTICATED}`,
      organizationId: null,
      requestId: "request-123",
      service: "web",
      userId: null,
    });
    expect(log.context).not.toHaveProperty("search");
    expect(log.expiresAt.getTime() - now.getTime()).toBe(30 * 24 * 60 * 60 * 1000);
  });

  it("persists unexpected API errors at error level", async () => {
    const error = new Error("database unavailable");
    const input = {
      details: { code: ERROR_CODES.INTERNAL_ERROR, status: 500 } as const,
      error,
      request: new Request("https://bill-bee.test/api/failure", { method: "POST" }),
      requestId: "request-500",
    };

    await logApiError(input);

    expect(collection).toHaveBeenCalledWith(COLLECTIONS.applicationLogs);
    expect(insertOne).toHaveBeenCalledWith(expect.objectContaining({
      level: "ERROR",
      requestId: "request-500",
    }));
  });

  it("replaces invalid caller-supplied request IDs", () => {
    const requestId = getApiRequestId(new Request("https://bill-bee.test/api/failure", {
      headers: { "x-request-id": "contains spaces and should not be trusted" },
    }));

    expect(requestId).toMatch(/^[0-9a-f-]{36}$/);
  });
});
