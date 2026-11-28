import "server-only";

import { cookies } from "next/headers";

import { SESSION_COOKIE_NAME } from "@/features/auth/server/session-cookie";
import { getServices } from "@/server/services";

export async function getCurrentSession() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const { auth } = await getServices();
  return auth.getSession(token);
}

export async function getCurrentSessionWithDestination() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  const { auth } = await getServices();
  return auth.getSessionWithDestination(token);
}
