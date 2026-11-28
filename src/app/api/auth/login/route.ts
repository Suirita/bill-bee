import type { NextRequest } from "next/server";

import { getServices } from "@/server/services";
import { ERROR_CODES } from "@/lib/errors/error-codes";
import { setSessionCookie } from "@/features/auth/server/session-cookie";
import { ApplicationError } from "@/server/errors/application-error";
import { dispatchPendingEmails } from "@/server/email/dispatch-pending-emails";
import { withApiErrorHandling } from "@/server/http/api-error-middleware";
import { getRateLimitKey, getRequestMetadata } from "@/server/http/request-metadata";
import { readJson, successResponse } from "@/server/http/api-response";

export const POST = withApiErrorHandling(async (request: NextRequest) => {
  const { auth, rateLimiter } = await getServices();
  if (!await rateLimiter.consume(getRateLimitKey(request, "login"), 10, 15 * 60_000)) {
    throw new ApplicationError(ERROR_CODES.AUTH_RATE_LIMITED, 429);
  }
  const result = await auth.login(await readJson(request), getRequestMetadata(request));
  if (result.status === "verification_required") {
    await dispatchPendingEmails(5).catch((error: unknown) => console.error(error));
    return successResponse(result);
  }

  const response = successResponse({ destination: result.destination, status: result.status });
  setSessionCookie(response, result.sessionToken, result.expiresAt);
  return response;
});
