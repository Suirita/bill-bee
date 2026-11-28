import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { ReactNode } from "react";

import { getCurrentSessionWithDestination } from "@/features/auth/server/current-session";

type GuestGuardProps = {
  children: ReactNode;
};

export default async function GuestGuard({ children }: GuestGuardProps) {
  await connection();
  const session = await getCurrentSessionWithDestination();

  if (session) redirect(session.destination);

  return children;
}
