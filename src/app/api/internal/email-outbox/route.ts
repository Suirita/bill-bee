import type { NextRequest } from "next/server";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { dispatchPendingEmails } from "@/server/email/dispatch-pending-emails";
import { ApplicationError } from "@/server/errors/application-error";
import { withApiErrorHandling } from "@/server/http/api-error-middleware";
import { successResponse } from "@/server/http/api-response";

export const POST = withApiErrorHandling(async (request: NextRequest) => {
  const secret = process.env.EMAIL_DISPATCH_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    throw new ApplicationError(ERROR_CODES.AUTH_UNAUTHENTICATED, 401);
  }
  return successResponse(await dispatchPendingEmails(50));
});
