import type { NextRequest } from "next/server";

import { requireSession } from "@/features/auth/server/require-session";
import { withApiErrorHandling } from "@/server/http/api-error-middleware";
import { readJson, successResponse } from "@/server/http/api-response";
import { getServices } from "@/server/services";

export const POST = withApiErrorHandling(async (request: NextRequest) => {
  const session = await requireSession(request);
  const { onboarding } = await getServices();
  return successResponse(await onboarding.saveAdditionalDetails(session.userId, await readJson(request)));
});
