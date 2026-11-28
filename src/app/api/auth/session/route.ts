import type { NextRequest } from "next/server";
import { connection } from "next/server";

import { requireSession } from "@/features/auth/server/require-session";
import { withApiErrorHandling } from "@/server/http/api-error-middleware";
import { successResponse } from "@/server/http/api-response";

export const GET = withApiErrorHandling(async (request: NextRequest) => {
  await connection();
  return successResponse(await requireSession(request));
});
