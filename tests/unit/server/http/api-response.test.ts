import { afterEach, describe, expect, it, vi } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ApplicationError } from "@/server/errors/application-error";
import { errorResponse } from "@/server/http/api-response";

describe("errorResponse", () => {
  afterEach(() => vi.restoreAllMocks());

  it("returns RFC 9457 problem details for expected failures", async () => {
    const response = errorResponse(new ApplicationError(ERROR_CODES.AUTH_EMAIL_INCORRECT, 401));

    expect(response.status).toBe(401);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(await response.json()).toEqual({
      code: ERROR_CODES.AUTH_EMAIL_INCORRECT,
      status: 401,
      title: "Unauthorized",
      type: "about:blank",
    });
  });

  it("does not expose internal exception messages", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = errorResponse(new Error("database password leaked here"));

    expect(response.status).toBe(500);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(await response.json()).toEqual({
      code: ERROR_CODES.INTERNAL_ERROR,
      status: 500,
      title: "Internal Server Error",
      type: "about:blank",
    });
  });
});
