import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { getRequestMetadata, getRateLimitKey } from "@/server/http/request-metadata";

function createRequest(forwardedFor?: string) {
  return new NextRequest("https://bill-bee.test/api/auth/login", {
    headers: forwardedFor ? { "x-forwarded-for": forwardedFor } : undefined,
  });
}

describe("request metadata", () => {
  it("ignores forwarding headers when no reverse proxy is trusted", () => {
    expect(getRequestMetadata(createRequest("203.0.113.10"), 0).ipAddress).toBeNull();
  });

  it("selects the address added before the configured trusted proxy hops", () => {
    const request = createRequest("198.51.100.7, 203.0.113.10, 192.0.2.5");

    expect(getRequestMetadata(request, 1).ipAddress).toBe("192.0.2.5");
    expect(getRequestMetadata(request, 2).ipAddress).toBe("203.0.113.10");
  });

  it("rejects malformed addresses instead of using them as rate-limit keys", () => {
    const request = createRequest("attacker-controlled");

    expect(getRequestMetadata(request, 1).ipAddress).toBeNull();
    expect(getRateLimitKey(request, "login", 1)).toBe("login:unknown");
  });
});
