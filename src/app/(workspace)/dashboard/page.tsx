import { Suspense } from "react";

import AuthGuard from "@/features/auth/components/auth-guard";

export default function DashboardPage() {
  return (
    <Suspense fallback={<main />}>
      <AuthGuard destination="/dashboard">
        <main />
      </AuthGuard>
    </Suspense>
  );
}
