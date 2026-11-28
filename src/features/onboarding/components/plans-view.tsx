"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useI18n } from "@/i18n/components/i18n-provider";
import PlanCards from "@/features/plans/components/plan-cards";
import { useToast } from "@/components/ui/toast-provider";
import { getApiErrorCode, postJson } from "@/lib/api-client";

export default function PlansView() {
  const { t } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const [pendingPlan, setPendingPlan] = useState<string | null>(null);

  const selectPlan = async (planCode: "starter" | "studio" | "business") => {
    if (pendingPlan) return;
    setPendingPlan(planCode);
    try {
      const result = await postJson<{ destination: string }>("/api/onboarding/plan", { planCode });
      toast.success(t("notifications.planSelected"));
      router.replace(result.destination);
    } catch (error) {
      toast.error(t(`apiErrors.${getApiErrorCode(error)}`));
      setPendingPlan(null);
    }
  };

  return (
    <section className="flex h-full w-full items-center overflow-hidden p-4 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/45 dark:text-white/45">
            {t("auth.plans.eyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tighter sm:text-4xl">{t("auth.plans.title")}</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-black/55 dark:text-white/60">
            {t("auth.plans.description")}
          </p>
        </div>

        <PlanCards
          className="auth-plan-cards mt-5 grid-flow-col auto-cols-[minmax(17rem,82%)] overflow-x-auto pb-2 md:grid-flow-row md:auto-cols-auto md:grid-cols-3"
          hrefForPlan={() => "/dashboard"}
          onSelectPlan={selectPlan}
          trigger="mount"
        />
      </div>
    </section>
  );
}
