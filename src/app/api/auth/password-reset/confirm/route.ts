import type { NextRequest } from "next/server";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ApplicationError } from "@/server/errors/application-error";
import { withApiErrorHandling } from "@/server/http/api-error-middleware";
import { getRateLimitKey } from "@/server/http/request-metadata";
import { readJson, successResponse } from "@/server/http/api-response";
import { getServices } from "@/server/services";

export const POST = withApiErrorHandling(async (request: NextRequest) => {
  const { auth, rateLimiter } = await getServices();
  if (!await rateLimiter.consume(getRateLimitKey(request, "password-reset-confirm"), 5, 15 * 60_000)) {
    throw new ApplicationError(ERROR_CODES.AUTH_RATE_LIMITED, 429);
  }
  return successResponse(await auth.resetPassword(await readJson(request)));
});
