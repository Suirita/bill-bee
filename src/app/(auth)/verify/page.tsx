import type { Metadata } from "next";
import { Suspense } from "react";

import GuestGuard from "@/features/auth/components/guest-guard";
import VerificationForm from "@/features/auth/components/verification-form";
import en from "@/i18n/messages/en.json";

export const metadata: Metadata = {
  title: `${en.auth.verify.title} — ${en.brand.name}`,
};

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="h-full w-full" />}>
      <GuestGuard>
        <VerificationForm />
      </GuestGuard>
    </Suspense>
  );
}
