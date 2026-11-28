import type { Metadata } from "next";
import { Suspense } from "react";

import GuestGuard from "@/features/auth/components/guest-guard";
import LoginForm from "@/features/auth/components/login-form";
import en from "@/i18n/messages/en.json";

export const metadata: Metadata = {
  title: `${en.auth.login.title} — ${en.brand.name}`,
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-full w-full" />}>
      <GuestGuard>
        <LoginForm />
      </GuestGuard>
    </Suspense>
  );
}
