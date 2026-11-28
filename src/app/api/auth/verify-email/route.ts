import type { NextRequest } from "next/server";

import { setSessionCookie } from "@/features/auth/server/session-cookie";
import { withApiErrorHandling } from "@/server/http/api-error-middleware";
import { readJson, successResponse } from "@/server/http/api-response";
import { getRequestMetadata } from "@/server/http/request-metadata";
import { getServices } from "@/server/services";

export const POST = withApiErrorHandling(async (request: NextRequest) => {
  const { auth } = await getServices();
  const result = await auth.verifyEmail(await readJson(request), getRequestMetadata(request));
  const response = successResponse({ destination: result.destination });
  setSessionCookie(response, result.sessionToken, result.expiresAt);
  return response;
});
