import type { Metadata } from "next";
import { Suspense } from "react";

import GuestGuard from "@/features/auth/components/guest-guard";
import ResetPasswordForm from "@/features/auth/components/reset-password-form";
import en from "@/i18n/messages/en.json";

export const metadata: Metadata = {
  title: `${en.auth.resetPassword.title} — ${en.brand.name}`,
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="h-full w-full" />}>
      <GuestGuard>
        <ResetPasswordForm />
      </GuestGuard>
    </Suspense>
  );
}
