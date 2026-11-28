import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "@/server/security/password";

describe("password hashing", () => {
  it("hashes a password without storing the clear text", async () => {
    const password = "Correct1!";
    const hash = await hashPassword(password);

    expect(hash).not.toContain(password);
    expect(await verifyPassword(hash, password)).toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword("Correct1!");

    expect(await verifyPassword(hash, "Wrong1!x")).toBe(false);
  });
});
