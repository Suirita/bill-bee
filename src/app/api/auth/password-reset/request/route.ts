import type { NextRequest } from "next/server";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ApplicationError } from "@/server/errors/application-error";
import { withApiErrorHandling } from "@/server/http/api-error-middleware";
import { readJson, successResponse } from "@/server/http/api-response";
import { getRateLimitKey } from "@/server/http/request-metadata";
import { getServices } from "@/server/services";
import { dispatchPendingEmails } from "@/server/email/dispatch-pending-emails";

export const POST = withApiErrorHandling(async (request: NextRequest) => {
  const { auth, rateLimiter } = await getServices();
  if (!await rateLimiter.consume(getRateLimitKey(request, "password-reset"), 3, 30 * 60_000)) {
    throw new ApplicationError(ERROR_CODES.AUTH_RATE_LIMITED, 429);
  }
  const result = await auth.requestPasswordReset(await readJson(request));
  await dispatchPendingEmails(5).catch((error: unknown) => console.error(error));
  return successResponse({ accepted: result.accepted });
});
