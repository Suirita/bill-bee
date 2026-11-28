"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { satisfiesPasswordPolicy } from "@/features/auth/auth-policy";
import CodeSlots from "@/features/auth/components/code-slots";
import { useI18n } from "@/i18n/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast-provider";
import { animations } from "@/lib/animation-config";
import { getApiErrorCode, postJson } from "@/lib/api-client";

export default function ResetPasswordForm() {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const challengeId = searchParams.get("challenge");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [hasError, setHasError] = useState(false);
  const passwordValid = useMemo(() => satisfiesPasswordPolicy(password), [password]);
  const canSubmit = Boolean(challengeId && code.length === 6 && passwordValid && password === confirmation);

  return (
    <form
      className="flex h-full w-full items-center overflow-y-auto p-6 sm:p-8 lg:p-10"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!canSubmit || !challengeId) return;
        setPending(true);
        setHasError(false);
        try {
          await postJson<{ success: true }>("/api/auth/password-reset/confirm", { challengeId, code, password });
          setSuccess(true);
          toast.success(t("auth.resetPassword.success"));
          window.setTimeout(() => router.push("/login"), 900);
        } catch (error) {
          setHasError(true);
          toast.error(t(`apiErrors.${getApiErrorCode(error)}`));
        } finally {
          setPending(false);
        }
      }}
    >
      <FieldGroup className="mx-auto max-w-sm gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45 dark:text-white/45">{t("auth.resetPassword.eyebrow")}</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tighter sm:text-5xl">{t("auth.resetPassword.title")}</h1>
          <p className="mt-4 leading-7 text-black/55 dark:text-white/60">{t("auth.resetPassword.description")}</p>
        </div>

        <Field>
          <FieldLabel>{t("auth.resetPassword.code")}</FieldLabel>
          <div className="overflow-hidden py-1" dir="ltr">
            <CodeSlots
              accentColor="#f5c451"
              bounce={animations.codeSlots.bounce}
              cascade={animations.codeSlots.cascadeMs}
              disabled={pending || success}
              gap={6}
              length={6}
              onChange={setCode}
              onComplete={setCode}
              radius={8}
              rise={animations.codeSlots.risePx}
              settle={animations.codeSlots.settleSeconds}
              slotSize={40}
              status={hasError ? "error" : success ? "success" : "idle"}
            />
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="new-password">{t("auth.common.password")}</FieldLabel>
          <Input className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6" id="new-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
        </Field>
        <Field>
          <FieldLabel htmlFor="confirm-new-password">{t("auth.common.confirmPassword")}</FieldLabel>
          <Input className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6" id="confirm-new-password" onChange={(event) => setConfirmation(event.target.value)} required type="password" value={confirmation} />
        </Field>

        <Button className="h-12 w-full bg-[#1d1d1b] font-semibold text-white hover:bg-[#30302d] dark:bg-[#f5c451] dark:text-[#1d1d1b] dark:hover:bg-[#ffd66e]" disabled={!canSubmit || pending || success} type="submit">
          {t("auth.resetPassword.submit")}
        </Button>
      </FieldGroup>
    </form>
  );
}
