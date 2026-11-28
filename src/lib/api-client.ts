import type { ErrorCode } from "@/lib/errors/error-codes";
import { ERROR_CODES } from "@/lib/errors/error-codes";

export class ApiClientError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
    this.name = "ApiClientError";
  }
}

export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    body: JSON.stringify(body),
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    method: "POST",
  });
  const payload = await response.json().catch(() => null) as { code?: ErrorCode; data?: T } | null;

  if (!response.ok || !payload?.data) {
    throw new ApiClientError(payload?.code ?? ERROR_CODES.INTERNAL_ERROR);
  }

  return payload.data;
}

export function getApiErrorCode(error: unknown) {
  return error instanceof ApiClientError ? error.code : ERROR_CODES.INTERNAL_ERROR;
}
