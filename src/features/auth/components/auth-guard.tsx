import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { ReactNode } from "react";

import { getCurrentSessionWithDestination } from "@/features/auth/server/current-session";

type AuthGuardProps = {
  children: ReactNode;
  destination?: string;
};

export default async function AuthGuard({ children, destination }: AuthGuardProps) {
  await connection();
  const session = await getCurrentSessionWithDestination();

  if (!session) redirect("/login");

  if (destination && session.destination !== destination) {
    redirect(session.destination);
  }

  return children;
}
