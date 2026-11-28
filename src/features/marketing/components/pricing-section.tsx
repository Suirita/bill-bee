"use client";

import { useI18n } from "@/i18n/components/i18n-provider";
import PlanCards from "@/features/plans/components/plan-cards";
import TextAnimation from "@/components/ui/scroll-text";

export default function PricingSection() {
  const { t } = useI18n();

  return (
    <section className="relative overflow-hidden bg-[#f8f3e8] px-5 py-20 transition-colors duration-(--motion-standard) dark:bg-[#121210] sm:px-8 sm:py-28 xl:py-40" data-scroll-snap id="pricing">
      <div className="honeycomb-pattern pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-7xl">
        <div className="grid gap-8 border-b border-black/15 pb-14 dark:border-white/15 lg:grid-cols-[0.7fr_1.3fr] lg:items-end">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-black/45 dark:text-white/50">{t("pricing.eyebrow")}</p>
          <TextAnimation
            as="h2"
            text={t("pricing.title")}
            classname="text-[clamp(2.8rem,6vw,6rem)] font-semibold leading-[0.94] tracking-[-0.055em]"
            direction="up"
          />
        </div>

        <PlanCards className="pt-8 md:grid-cols-2 xl:grid-cols-3" />
        <p className="mt-5 text-center text-xs text-black/40 dark:text-white/45">
          {t("pricing.note")}
        </p>
      </div>
    </section>
  );
}
