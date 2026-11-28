"use client";

import Link from "next/link";
import { useState } from "react";

import { useI18n } from "@/i18n/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast-provider";
import { getApiErrorCode, postJson } from "@/lib/api-client";

export default function ForgotPasswordForm() {
  const { t } = useI18n();
  const toast = useToast();
  const [pending, setPending] = useState(false);

  return (
    <form
      className="flex h-full w-full items-center overflow-y-auto p-6 sm:p-8 lg:p-10"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        const formData = new FormData(event.currentTarget);
        try {
          await postJson<{ accepted: true }>("/api/auth/password-reset/request", { email: formData.get("email") });
          toast.success(t("auth.forgotPassword.sent"));
        } catch (error) {
          toast.error(t(`apiErrors.${getApiErrorCode(error)}`));
        } finally {
          setPending(false);
        }
      }}
    >
      <FieldGroup className="mx-auto max-w-sm gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45 dark:text-white/45">{t("auth.forgotPassword.eyebrow")}</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tighter sm:text-5xl">{t("auth.forgotPassword.title")}</h1>
          <p className="mt-4 leading-7 text-black/55 dark:text-white/60">{t("auth.forgotPassword.description")}</p>
        </div>

        <Field>
          <FieldLabel htmlFor="reset-email">{t("auth.common.email")}</FieldLabel>
          <Input
            autoComplete="email"
            className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6"
            id="reset-email"
            name="email"
            placeholder={t("auth.common.emailPlaceholder")}
            required
            type="email"
          />
        </Field>

        <Button className="h-12 w-full bg-[#1d1d1b] font-semibold text-white hover:bg-[#30302d] dark:bg-[#f5c451] dark:text-[#1d1d1b] dark:hover:bg-[#ffd66e]" disabled={pending} type="submit">
          {t("auth.forgotPassword.submit")}
        </Button>
        <Link className="text-center text-sm font-medium underline underline-offset-4" href="/login">{t("auth.forgotPassword.back")}</Link>
      </FieldGroup>
    </form>
  );
}
