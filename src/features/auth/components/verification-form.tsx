"use client";

import { MailCheck, RefreshCw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import CodeSlots, { type CodeSlotsStatus } from "@/features/auth/components/code-slots";
import { useI18n } from "@/i18n/components/i18n-provider";
import AnimatedContent from "@/components/effects/react-bits/animations/AnimatedContent";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast-provider";
import { animations } from "@/lib/animation-config";
import { getApiErrorCode, postJson } from "@/lib/api-client";

type VerificationPhase = CodeSlotsStatus | "checking";

export default function VerificationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const toast = useToast();
  const [phase, setPhase] = useState<VerificationPhase>("idle");
  const [resetKey, setResetKey] = useState(0);
  const challengeId = searchParams.get("challenge");
  const slotStatus: CodeSlotsStatus = phase === "checking" ? "idle" : phase;

  const verifyCode = async (code: string) => {
    setPhase("checking");
    try {
      if (!challengeId) throw new Error("missing challenge");
      const result = await postJson<{ destination: string }>("/api/auth/verify-email", { challengeId, code });
      await new Promise((resolve) => window.setTimeout(resolve, animations.codeSlots.verificationDelayMs));
      setPhase("success");
      toast.success(t("auth.verify.status.success"));
      await new Promise((resolve) => window.setTimeout(resolve, animations.codeSlots.successHoldMs));
      router.replace(result.destination);
    } catch (error) {
      toast.error(t(`apiErrors.${getApiErrorCode(error)}`));
      setPhase("error");
    }
  };

  const resendCode = async () => {
    setPhase("checking");
    try {
      if (!challengeId) throw new Error("missing challenge");
      const result = await postJson<{ challengeId: string }>("/api/auth/resend-verification", { challengeId });
      router.replace(`/verify?challenge=${encodeURIComponent(result.challengeId)}`);
      setResetKey((key) => key + 1);
      setPhase("idle");
      toast.success(t("auth.verify.resent"));
    } catch (error) {
      toast.error(t(`apiErrors.${getApiErrorCode(error)}`));
      setPhase("error");
    }
  };

  return (
    <AnimatedContent
      blur={animations.authTransition.designBlurPx}
      className="w-full max-w-xl text-center"
      direction="vertical"
      distance={animations.authTransition.designDistancePx}
      duration={animations.authTransition.designDurationSeconds}
      ease={animations.authTransition.designEase}
      stagger={animations.authTransition.designStaggerSeconds}
      trigger="mount"
    >
      <span className="mx-auto grid size-14 place-items-center rounded-(--component-radius) bg-[#f5c451] shadow-(--component-shadow)">
        <MailCheck aria-hidden="true" className="size-6" />
      </span>

      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45">{t("auth.verify.eyebrow")}</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tighter sm:text-5xl">{t("auth.verify.title")}</h1>
        <p className="mx-auto mt-4 max-w-md leading-7 text-black/55">{t("auth.verify.description")}</p>
      </div>

      <div className="mt-9 flex w-full justify-center overflow-hidden py-2" dir="ltr">
        <CodeSlots
          accentColor="#1d1d1b"
          ariaLabel={t("auth.verify.ariaLabel")}
          autoFocus
          bounce={animations.codeSlots.bounce}
          cascade={animations.codeSlots.cascadeMs}
          className="auth-code-slots"
          dangerColor="#dc2626"
          digitColor="#f7f3e9"
          disabled={phase === "checking"}
          gap={8}
          inkColor="#1d1d1b"
          key={resetKey}
          length={6}
          onChange={() => {
            if (phase !== "checking" && phase !== "idle") setPhase("idle");
          }}
          onComplete={verifyCode}
          radius={8}
          rise={animations.codeSlots.risePx}
          settle={animations.codeSlots.settleSeconds}
          slotColor="#fffdf8"
          slotSize={44}
          status={slotStatus}
        />
      </div>

      <p aria-live="polite" className="mt-5 min-h-6 text-sm font-medium text-black/55">
        {phase === "idle" || phase === "checking" ? t(`auth.verify.status.${phase}`) : null}
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2 text-sm text-black/55">
        <span>{t("auth.verify.resendPrompt")}</span>
        <Button
          className="h-9 bg-[#fffdf8] px-3 font-semibold text-[#1d1d1b] hover:bg-white"
          disabled={phase === "checking"}
          onClick={resendCode}
          type="button"
          variant="outline"
        >
          <RefreshCw aria-hidden="true" className="size-3.5" />
          {t("auth.verify.resendAction")}
        </Button>
      </div>
    </AnimatedContent>
  );
}
