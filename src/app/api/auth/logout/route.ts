import type { NextRequest } from "next/server";

import { clearSessionCookie, readSessionCookie } from "@/features/auth/server/session-cookie";
import { withApiErrorHandling } from "@/server/http/api-error-middleware";
import { successResponse } from "@/server/http/api-response";
import { getServices } from "@/server/services";

export const POST = withApiErrorHandling(async (request: NextRequest) => {
  const { auth } = await getServices();
  await auth.logout(readSessionCookie(request));
  const response = successResponse({ success: true });
  clearSessionCookie(response);
  return response;
});
