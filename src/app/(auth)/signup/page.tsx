import type { Metadata } from "next";
import { Suspense } from "react";

import GuestGuard from "@/features/auth/components/guest-guard";
import SignupForm from "@/features/auth/components/signup-form";
import en from "@/i18n/messages/en.json";

export const metadata: Metadata = {
  title: `${en.auth.signup.title} — ${en.brand.name}`,
};

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="h-full w-full" />}>
      <GuestGuard>
        <SignupForm />
      </GuestGuard>
    </Suspense>
  );
}
