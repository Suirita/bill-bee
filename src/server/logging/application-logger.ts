import "server-only";

import { randomUUID } from "node:crypto";

import { COLLECTIONS } from "@/server/database/collections";
import { getDatabaseConnection } from "@/server/database/database";
import type { ApplicationLog } from "@/server/domain/application-log";
import type { ApiErrorDetails } from "@/server/http/api-response";

const APPLICATION_LOG_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const REQUEST_ID_PATTERN = /^[a-zA-Z0-9._:-]{1,128}$/;

export type ApiErrorLogInput = {
  details: ApiErrorDetails;
  error: unknown;
  request: Request | null;
  requestId: string;
};

function serializeError(error: unknown): ApplicationLog["error"] {
  if (error instanceof Error) {
    return {
      message: error.message,
      name: error.name,
      stack: error.stack ?? null,
    };
  }

  return {
    message: String(error),
    name: "UnknownError",
    stack: null,
  };
}

export function getApiRequestId(request: Request | null) {
  const suppliedRequestId = request?.headers.get("x-request-id")?.trim();
  return suppliedRequestId && REQUEST_ID_PATTERN.test(suppliedRequestId)
    ? suppliedRequestId
    : randomUUID();
}

export function createApiErrorLog({ details, error, request, requestId }: ApiErrorLogInput, now = new Date()) {
  const pathname = request ? new URL(request.url).pathname : null;

  return {
    context: {
      code: details.code,
      method: request?.method ?? null,
      pathname,
      status: details.status,
    },
    createdAt: now,
    error: serializeError(error),
    expiresAt: new Date(now.getTime() + APPLICATION_LOG_RETENTION_MS),
    id: randomUUID(),
    level: details.status >= 500 ? "ERROR" : "WARN",
    message: `API request failed: ${details.code}`,
    organizationId: null,
    requestId,
    service: "web",
    userId: null,
  } satisfies ApplicationLog;
}

export async function logApiError(input: ApiErrorLogInput) {
  const { db } = await getDatabaseConnection();
  const log = createApiErrorLog(input);
  await db.collection<ApplicationLog>(COLLECTIONS.applicationLogs).insertOne(log);
}
