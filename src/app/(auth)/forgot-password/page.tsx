import type { Metadata } from "next";
import { Suspense } from "react";

import ForgotPasswordForm from "@/features/auth/components/forgot-password-form";
import GuestGuard from "@/features/auth/components/guest-guard";
import en from "@/i18n/messages/en.json";

export const metadata: Metadata = {
  title: `${en.auth.forgotPassword.title} — ${en.brand.name}`,
};

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="h-full w-full" />}>
      <GuestGuard>
        <ForgotPasswordForm />
      </GuestGuard>
    </Suspense>
  );
}
