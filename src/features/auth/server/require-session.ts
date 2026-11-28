import "server-only";

import type { NextRequest } from "next/server";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { readSessionCookie } from "@/features/auth/server/session-cookie";
import { ApplicationError } from "@/server/errors/application-error";
import { getServices } from "@/server/services";

export async function requireSession(request: NextRequest) {
  const token = readSessionCookie(request);
  const { auth } = await getServices();
  const session = await auth.getSession(token);
  if (!session) throw new ApplicationError(ERROR_CODES.AUTH_UNAUTHENTICATED, 401);
  return session;
}
