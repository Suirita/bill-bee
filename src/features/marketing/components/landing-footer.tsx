"use client";

import { useI18n } from "@/i18n/components/i18n-provider";
import AuthTransitionLink from "@/features/auth/components/auth-transition-link";

export default function LandingFooter() {
  const { t } = useI18n();

  return (
    <footer className="bg-[#f8f3e8] px-5 py-10 transition-colors duration-(--motion-standard) dark:bg-[#121210] sm:px-8" data-scroll-snap data-scroll-snap-align="end" id="footer">
      <div className="mx-auto grid max-w-7xl gap-10 border-t border-black/10 pt-10 text-sm text-black/50 dark:border-white/10 dark:text-white/50 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <span className="text-xl font-semibold text-black dark:text-[#f7f3e9]">{t("brand.name")}</span>
          <p className="mt-3 max-w-md leading-6">{t("footer.description")}</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3 font-medium">
          <a className="transition-colors duration-(--motion-fast) hover:text-black dark:hover:text-white" href="#workflow">{t("footer.product")}</a>
          <a className="transition-colors duration-(--motion-fast) hover:text-black dark:hover:text-white" href="#pricing">{t("footer.pricing")}</a>
          <AuthTransitionLink className="transition-colors duration-(--motion-fast) hover:text-black dark:hover:text-white" href="/login">
            {t("footer.getStarted")}
          </AuthTransitionLink>
        </div>
      </div>
    </footer>
  );
}
