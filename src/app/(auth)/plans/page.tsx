import type { Metadata } from "next";
import { Suspense } from "react";

import AuthGuard from "@/features/auth/components/auth-guard";
import PlansView from "@/features/onboarding/components/plans-view";
import en from "@/i18n/messages/en.json";

export const metadata: Metadata = {
  title: `${en.auth.plans.title} — ${en.brand.name}`,
};

export default function PlansPage() {
  return (
    <Suspense fallback={<div className="h-full w-full" />}>
      <AuthGuard destination="/plans">
        <PlansView />
      </AuthGuard>
    </Suspense>
  );
}
