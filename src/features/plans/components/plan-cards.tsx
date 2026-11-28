"use client";

import { Check } from "lucide-react";

import CreativeCta from "@/features/marketing/components/creative-cta";
import { useI18n } from "@/i18n/components/i18n-provider";
import AnimatedContent from "@/components/effects/react-bits/animations/AnimatedContent";
import { animations } from "@/lib/animation-config";
import { cn } from "@/lib/utils";

const plans = [
  {
    key: "starter",
    price: "$0",
    featureCount: 3,
    tone: "bg-white/60 text-[#1d1d1b] dark:bg-[#1b1b18] dark:text-[#f7f3e9]",
    borderTone: "border-black/10 dark:border-white/10",
    mutedTone: "text-black/45 dark:text-white/50",
    descriptionTone: "text-black/60 dark:text-white/60",
    detailTone: "bg-black/8 dark:bg-white/10",
    featured: false,
  },
  {
    key: "studio",
    price: "$19",
    featureCount: 4,
    tone: "bg-[#f5c451] text-[#1d1d1b]",
    borderTone: "border-black/10",
    mutedTone: "text-black/45",
    descriptionTone: "text-black/60",
    detailTone: "bg-black/8",
    featured: true,
  },
  {
    key: "business",
    price: "$49",
    featureCount: 4,
    tone: "bg-[#dff3e7] text-[#1d1d1b] dark:bg-[#19352c] dark:text-[#f1f8f4]",
    borderTone: "border-black/10 dark:border-white/10",
    mutedTone: "text-black/45 dark:text-white/55",
    descriptionTone: "text-black/60 dark:text-white/60",
    detailTone: "bg-black/8 dark:bg-white/10",
    featured: false,
  },
] as const;

type PlanCardsProps = {
  className?: string;
  hrefForPlan?: (plan: (typeof plans)[number]["key"]) => string;
  onSelectPlan?: (plan: (typeof plans)[number]["key"]) => void | Promise<void>;
  trigger?: "mount" | "scroll";
};

export default function PlanCards({
  className,
  hrefForPlan = () => "/login",
  onSelectPlan,
  trigger = "scroll",
}: PlanCardsProps) {
  const { t } = useI18n();

  return (
    <AnimatedContent
      blur={animations.pricingCards.blurPx}
      className={cn("grid gap-4", className)}
      direction="vertical"
      distance={animations.pricingCards.distancePx}
      duration={animations.pricingCards.durationSeconds}
      ease={animations.pricingCards.ease}
      once={trigger === "mount" || !animations.pricingCards.replayOnReentry}
      stagger={animations.pricingCards.staggerSeconds}
      threshold={animations.pricingCards.threshold}
      trigger={trigger}
    >
      {plans.map((plan) => {
        const planName = t(`pricing.plans.${plan.key}.name`);

        return (
          <article
            className={`relative flex min-h-104 flex-col overflow-hidden rounded-(--component-radius) border p-5 shadow-(--component-shadow) transition-colors duration-(--motion-standard) sm:p-6 ${plan.borderTone} ${plan.tone}`}
            key={plan.key}
          >
            {plan.featured && (
              <span className="absolute inset-e-5 top-5 rounded-full bg-[#1d1d1b] px-3 py-1 text-xs font-semibold text-white sm:inset-e-6 sm:top-6">
                {t("pricing.popular")}
              </span>
            )}
            <p className={`text-sm font-semibold uppercase tracking-[0.18em] ${plan.mutedTone}`}>{planName}</p>
            <div className="mt-6 flex items-end gap-2">
              <span className="text-5xl font-semibold tracking-[-0.06em]">{plan.price}</span>
              <span className={`pb-1.5 text-sm ${plan.mutedTone}`}>{t("pricing.perMonth")}</span>
            </div>
            <p className={`mt-4 max-w-sm leading-6 ${plan.descriptionTone}`}>{t(`pricing.plans.${plan.key}.description`)}</p>
            <ul className="mt-6 space-y-3">
              {Array.from({ length: plan.featureCount }, (_, index) => {
                const feature = t(`pricing.plans.${plan.key}.feature${index + 1}`);
                return (
                  <li className="flex items-center gap-3 text-sm font-medium" key={feature}>
                    <span className={`grid size-6 place-items-center rounded-full ${plan.detailTone}`}>
                      <Check className="size-3.5" />
                    </span>
                    {feature}
                  </li>
                );
              })}
            </ul>
            <CreativeCta
              className="mt-auto w-full"
              href={hrefForPlan(plan.key)}
              label={t("pricing.choose", { plan: planName })}
              onClick={onSelectPlan ? (event) => {
                event.preventDefault();
                void onSelectPlan(plan.key);
              } : undefined}
            />
          </article>
        );
      })}
    </AnimatedContent>
  );
}
