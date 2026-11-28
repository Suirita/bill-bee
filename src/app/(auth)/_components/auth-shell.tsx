"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { AuthFlowContext, type KybStep } from "@/features/onboarding/components/auth-flow-context";
import AuthVisual from "./auth-visual";
import { useI18n } from "@/i18n/components/i18n-provider";
import LocaleSwitcher from "@/i18n/components/locale-switcher";
import ThemeToggle from "@/components/theme/theme-toggle";
import { Card } from "@/components/ui/card";
import { animations } from "@/lib/animation-config";

type PlanTransition = "to-plans" | "to-kyb" | null;
type RouteTransitionState = {
  pathname: string;
  planTransition: PlanTransition;
};

function getPlanTransition(previousPathname: string, pathname: string): PlanTransition {
  if (previousPathname === "/kyb" && pathname === "/plans") return "to-plans";
  if (previousPathname === "/plans" && pathname === "/kyb") return "to-kyb";
  return null;
}

export default function AuthShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { direction, t } = useI18n();
  const [kybStep, setKybStep] = useState<KybStep>(1);
  const [routeTransition, setRouteTransition] = useState<RouteTransitionState>({ pathname, planTransition: null });
  if (routeTransition.pathname !== pathname) {
    setRouteTransition({
      pathname,
      planTransition: getPlanTransition(routeTransition.pathname, pathname),
    });
  }
  const activePlanTransition = routeTransition.planTransition;
  const isSignup = pathname === "/signup";
  const isVerify = pathname === "/verify";
  const isKyb = pathname === "/kyb";
  const isPlans = pathname === "/plans";
  const isKybProfile = isKyb && kybStep === 2;
  const reverseLayout = isSignup || isKybProfile;
  const formOnLeft = direction === "ltr" ? !reverseLayout : reverseLayout;
  const visualOnLeft = !formOnLeft;
  const visualVariant = isVerify ? "verify" : isSignup ? "signup" : pathname === "/kyb" || isPlans ? "kyb" : "login";
  const isPlanTransition = activePlanTransition !== null;
  const spring = reduceMotion
    ? { duration: 0 }
    : {
        type: "spring" as const,
        stiffness: animations.authTransition.springStiffness,
        damping: animations.authTransition.springDamping,
        mass: animations.authTransition.springMass,
      };

  const visualAnimation = useMemo(() => {
    const kybVisualOnLeft = direction === "ltr" ? kybStep === 2 : kybStep === 1;
    const transitionVisualOnLeft = activePlanTransition ? kybVisualOnLeft : visualOnLeft;
    const restingLeft = transitionVisualOnLeft ? "0%" : "44%";

    if (activePlanTransition === "to-plans") {
      return {
        left: [restingLeft, "0%", "0%"],
        width: ["56%", "100%", "100%"],
        x: ["0%", "0%", "-100%"],
      };
    }

    if (activePlanTransition === "to-kyb") {
      return {
        left: ["0%", "0%", restingLeft],
        width: ["100%", "100%", "56%"],
        x: ["-100%", "0%", "0%"],
      };
    }

    if (isPlans) {
      return { left: "0%", width: "100%", x: "-100%" };
    }

    return { left: isVerify || visualOnLeft ? "0%" : "44%", width: isVerify ? "100%" : "56%", x: "0%" };
  }, [activePlanTransition, direction, isPlans, isVerify, kybStep, visualOnLeft]);
  const visualTransition = isPlanTransition
    ? {
        duration: reduceMotion ? 0 : animations.authTransition.planSlideDurationSeconds,
        ease: animations.authTransition.planSegmentEases as [
          [number, number, number, number],
          [number, number, number, number],
        ],
        times: animations.authTransition.planSlideTimes,
      }
    : spring;

  useEffect(() => {
    router.prefetch("/plans");
  }, [router]);

  const handleVisualAnimationComplete = () => {
    if (activePlanTransition) {
      setRouteTransition((current) => ({ ...current, planTransition: null }));
    }
  };

  return (
    <AuthFlowContext.Provider value={{ kybStep, setKybStep }}>
      <main className="relative flex min-h-svh flex-col overflow-hidden bg-[#f8f3e8] pb-8 text-[#1d1d1b] transition-colors duration-(--motion-standard) dark:bg-[#121210] dark:text-[#f7f3e9]">
        <div className="honeycomb-pattern pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -left-40 top-1/3 size-96 rounded-full bg-[#f5c451]/25 blur-3xl dark:bg-[#f5c451]/10" />

      <div className="relative z-40 h-16">
        <header className="isolate w-full border border-x-0 border-t-0 border-black/10 bg-[#f8f3e8]/88 backdrop-blur-xl dark:border-white/10 dark:bg-[#121210]/88">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
            <Link className="flex items-center gap-3 font-semibold tracking-tight" href="/">
              <span className="grid size-9 place-items-center rounded-xl bg-[#f5c451] font-black text-black shadow-[3px_3px_0_#1d1d1b]">
                {t("brand.mark")}
              </span>
              <span className="hidden text-lg sm:inline">{t("brand.name")}</span>
            </Link>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LocaleSwitcher />
            </div>
          </div>
        </header>
      </div>

      <div className="relative z-0 mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="w-full">
          <Card className="relative h-[720px] w-full overflow-hidden rounded-(--component-radius) border border-black/10 bg-[#fffdf8] p-0 shadow-(--component-shadow) ring-0 dark:border-white/10 dark:bg-[#1b1b18]">
            <AnimatePresence initial={false}>
              {!isVerify ? (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className={isPlans || isKyb
                    ? "absolute inset-0 z-10 flex items-center"
                    : `absolute inset-y-0 z-10 flex w-full items-center md:w-[44%] ${formOnLeft ? "left-0" : "right-0"}`}
                  exit={{ opacity: 0, y: reduceMotion ? 0 : -animations.authTransition.contentOffsetPx }}
                  initial={{ opacity: 0, y: reduceMotion ? 0 : animations.authTransition.contentOffsetPx }}
                  key={`${pathname}-${direction}`}
                  transition={{
                    delay:
                      reduceMotion || !isPlanTransition
                        ? 0
                        : animations.authTransition.planSlideDurationSeconds * animations.authTransition.planSlideTimes[1],
                    duration: reduceMotion ? 0 : animations.authTransition.contentDurationSeconds,
                  }}
                >
                  {children}
                </motion.div>
              ) : null}
            </AnimatePresence>

            <motion.div
              animate={visualAnimation}
              className={`absolute inset-y-0 left-0 z-20 ${isVerify || isPlans || isPlanTransition ? "block" : "hidden md:block"}`}
              initial={false}
              onAnimationComplete={handleVisualAnimationComplete}
              transition={visualTransition}
            >
              <AuthVisual sequenceKey={visualVariant === "kyb" ? kybStep : visualVariant} variant={visualVariant}>
                {isVerify ? children : null}
              </AuthVisual>
            </motion.div>
          </Card>

          <p className="mx-auto mt-5 max-w-2xl px-4 text-center text-xs leading-5 text-black/40 dark:text-white/40">
            {t("auth.common.termsLead")} <a className="underline underline-offset-4 hover:text-black dark:hover:text-white" href="#">{t("auth.common.terms")}</a>{" "}
            {t("auth.common.and")} <a className="underline underline-offset-4 hover:text-black dark:hover:text-white" href="#">{t("auth.common.privacy")}</a>.
          </p>
        </div>
      </div>
      </main>
    </AuthFlowContext.Provider>
  );
}
