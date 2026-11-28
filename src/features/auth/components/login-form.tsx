"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { isEmailFormatValid } from "@/features/auth/auth-policy";
import { useI18n } from "@/i18n/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast-provider";
import { getApiErrorCode, postJson } from "@/lib/api-client";

type LoginResponse =
  | { challengeId: string; status: "verification_required" }
  | { destination: string; status: "authenticated" };

export default function LoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const canSignIn = isEmailFormatValid(email) && password.length > 0;

  return (
    <form
      className="flex h-full w-full items-center overflow-y-auto p-6 sm:p-8 lg:p-10"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!canSignIn) return;
        setPending(true);

        try {
          const result = await postJson<LoginResponse>("/api/auth/login", {
            email,
            password,
          });
          if (result.status === "authenticated") {
            toast.success(t("notifications.loginSuccess"));
          }
          router.push(result.status === "verification_required"
            ? `/verify?challenge=${encodeURIComponent(result.challengeId)}`
            : result.destination);
        } catch (error) {
          toast.error(t(`apiErrors.${getApiErrorCode(error)}`));
        } finally {
          setPending(false);
        }
      }}
    >
      <FieldGroup className="mx-auto max-w-sm gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45 dark:text-white/45">
                  {t("auth.login.eyebrow")}
                </p>
                <h1 className="mt-4 text-4xl font-semibold tracking-tighter sm:text-5xl">{t("auth.login.title")}</h1>
                <p className="mt-4 leading-7 text-black/55 dark:text-white/60">{t("auth.login.description")}</p>
              </div>

              <Field>
                <FieldLabel htmlFor="login-email">{t("auth.common.email")}</FieldLabel>
                <Input
                  autoComplete="email"
                  className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6"
                  id="login-email"
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t("auth.common.emailPlaceholder")}
                  required
                  type="email"
                  value={email}
                />
              </Field>

              <Field>
                <div className="flex items-center justify-between gap-3">
                  <FieldLabel htmlFor="login-password">{t("auth.common.password")}</FieldLabel>
                  <Link className="text-xs font-medium text-black/50 transition-colors hover:text-black dark:text-white/50 dark:hover:text-white" href="/forgot-password">
                    {t("auth.common.forgotPassword")}
                  </Link>
                </div>
                <Input
                  autoComplete="current-password"
                  className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6"
                  id="login-password"
                  name="password"
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
              </Field>

              <Button className="h-12 w-full bg-[#1d1d1b] font-semibold text-white hover:bg-[#30302d] dark:bg-[#f5c451] dark:text-[#1d1d1b] dark:hover:bg-[#ffd66e]" disabled={!canSignIn || pending} type="submit">
                {t("auth.login.submit")}
              </Button>

              <FieldDescription className="text-center">
                {t("auth.login.prompt")} <Link href="/signup">{t("auth.login.alternate")}</Link>
              </FieldDescription>
      </FieldGroup>
    </form>
  );
}
