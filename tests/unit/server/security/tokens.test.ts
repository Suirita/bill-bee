import { describe, expect, it } from "vitest";

import {
  createOpaqueToken,
  createVerificationCode,
  hashOpaqueToken,
  hashVerificationCode,
} from "@/server/security/tokens";

describe("opaque tokens", () => {
  it("creates high-entropy URL-safe values and stable hashes", () => {
    const token = createOpaqueToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(hashOpaqueToken(token)).toBe(hashOpaqueToken(token));
    expect(hashOpaqueToken(token)).not.toBe(token);
  });
});

describe("verification codes", () => {
  it("creates six digits and hashes them with a server secret", () => {
    const code = createVerificationCode();
    const secret = "test-verification-secret";

    expect(code).toMatch(/^\d{6}$/);
    expect(hashVerificationCode(code, secret)).toBe(hashVerificationCode(code, secret));
    expect(hashVerificationCode(code, `${secret}-other`)).not.toBe(hashVerificationCode(code, secret));
  });
});
