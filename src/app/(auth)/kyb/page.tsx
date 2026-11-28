import type { Metadata } from "next";
import { Suspense } from "react";

import AuthGuard from "@/features/auth/components/auth-guard";
import KybForm from "@/features/onboarding/components/kyb-form";
import en from "@/i18n/messages/en.json";

export const metadata: Metadata = {
  title: `${en.auth.kyb.title} — ${en.brand.name}`,
};

type KybPageProps = {
  searchParams: Promise<{ step?: string | string[] }>;
};

async function GuardedKybPage({ searchParams }: KybPageProps) {
  const step = (await searchParams).step;
  const destination = step === "profile" ? "/kyb?step=profile" : "/kyb";

  return (
    <AuthGuard destination={destination}>
      <KybForm />
    </AuthGuard>
  );
}

export default function KybPage(props: KybPageProps) {
  return (
    <Suspense fallback={<div className="h-full w-full" />}>
      <GuardedKybPage {...props} />
    </Suspense>
  );
}
