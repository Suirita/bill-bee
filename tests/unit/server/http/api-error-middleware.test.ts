import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const logApiError = vi.hoisted(() => vi.fn(async () => undefined));

vi.mock("@/server/logging/application-logger", () => ({
  getApiRequestId: () => "test-request-id",
  logApiError,
}));

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ApplicationError } from "@/server/errors/application-error";
import { withApiErrorHandling } from "@/server/http/api-error-middleware";

describe("withApiErrorHandling", () => {
  beforeEach(() => {
    logApiError.mockReset();
    logApiError.mockResolvedValue(undefined);
  });

  afterEach(() => vi.restoreAllMocks());

  it("returns a successful handler response unchanged", async () => {
    const handler = withApiErrorHandling(async (value: string) => Response.json({ value }, { status: 201 }));

    const response = await handler("created");

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ value: "created" });
    expect(logApiError).not.toHaveBeenCalled();
  });

  it("normalizes expected application errors", async () => {
    const error = new ApplicationError(ERROR_CODES.AUTH_UNAUTHENTICATED, 401);
    const request = new Request("https://bill-bee.test/api/auth/session");
    const handler = withApiErrorHandling(async (receivedRequest: Request) => {
      expect(receivedRequest).toBe(request);
      throw error;
    });

    const response = await handler(request);

    expect(response.status).toBe(401);
    expect(response.headers.get("x-request-id")).toBe("test-request-id");
    expect(await response.json()).toEqual({
      code: ERROR_CODES.AUTH_UNAUTHENTICATED,
      status: 401,
      title: "Unauthorized",
      type: "about:blank",
    });
    expect(logApiError).toHaveBeenCalledWith({
      details: { code: ERROR_CODES.AUTH_UNAUTHENTICATED, status: 401 },
      error,
      request,
      requestId: "test-request-id",
    });
  });

  it("redacts unexpected exception details", async () => {
    const error = new Error("database password leaked here");
    const request = new Request("https://bill-bee.test/api/failure", { method: "POST" });
    const handler = withApiErrorHandling(async (receivedRequest: Request) => {
      expect(receivedRequest).toBe(request);
      throw error;
    });

    const response = await handler(request);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      code: ERROR_CODES.INTERNAL_ERROR,
      status: 500,
      title: "Internal Server Error",
      type: "about:blank",
    });
    expect(logApiError).toHaveBeenCalledWith({
      details: { code: ERROR_CODES.INTERNAL_ERROR, status: 500 },
      error,
      request,
      requestId: "test-request-id",
    });
  });

  it("preserves the original response when application logging fails", async () => {
    const loggingError = new Error("logging unavailable");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logApiError.mockRejectedValueOnce(loggingError);
    const handler = withApiErrorHandling(async () => {
      throw new ApplicationError(ERROR_CODES.AUTH_RATE_LIMITED, 429);
    });

    const response = await handler();

    expect(response.status).toBe(429);
    expect((await response.json()).code).toBe(ERROR_CODES.AUTH_RATE_LIMITED);
    expect(consoleError).toHaveBeenCalledWith("Failed to persist API error log", loggingError);
  });

  it("rethrows Next.js framework control-flow errors", async () => {
    const handler = withApiErrorHandling(async () => redirect("/login"));

    await expect(handler()).rejects.toMatchObject({
      digest: expect.stringContaining("NEXT_REDIRECT"),
    });
    expect(logApiError).not.toHaveBeenCalled();
  });
});
