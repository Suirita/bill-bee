import "server-only";

import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";

export function createOpaqueToken() {
  return randomBytes(32).toString("base64url");
}

export function hashOpaqueToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("base64url");
}

export function createVerificationCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashVerificationCode(code: string, secret: string) {
  return createHmac("sha256", secret).update(code, "utf8").digest("base64url");
}
