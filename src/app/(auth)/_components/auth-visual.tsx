"use client";

import { BadgeCheck, Building2, Check, FileCheck2, ReceiptText, ShieldCheck, Sparkles, Users } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { useI18n } from "@/i18n/components/i18n-provider";
import AnimatedContent from "@/components/effects/react-bits/animations/AnimatedContent";
import { animations } from "@/lib/animation-config";

type AuthVisualProps = {
  children?: React.ReactNode;
  sequenceKey?: React.Key;
  variant: "login" | "signup" | "verify" | "kyb";
};

export default function AuthVisual({ children, sequenceKey, variant }: AuthVisualProps) {
  const reduceMotion = useReducedMotion();
  const isSignup = variant === "signup";
  const isVerify = variant === "verify";
  const isKyb = variant === "kyb";

  return (
    <motion.aside
      animate={{ backgroundColor: isVerify ? "#dff3e7" : isSignup ? "#1d1d1b" : "#f5c451" }}
      className={`relative flex h-full overflow-hidden p-5 sm:p-8 lg:p-10 ${isSignup ? "text-[#f7f3e9]" : "text-[#1d1d1b]"}`}
      initial={false}
      transition={{ duration: reduceMotion ? 0 : animations.authTransition.contentDurationSeconds }}
    >
      <div
        className={`honeycomb-pattern absolute inset-0 mask-[linear-gradient(to_bottom,black,transparent_84%)] ${isSignup ? "honeycomb-pattern--light" : "honeycomb-pattern--ink"}`}
      />
      <div className="absolute -right-20 -top-20 size-72 rounded-full border-44 border-white/25" />

      <AnimatePresence initial={false} mode="wait">
        <motion.div
          animate={{ opacity: 1, scale: 1, x: 0 }}
          className={`relative flex h-full w-full ${isVerify ? "items-center justify-center" : "flex-col justify-between"}`}
          exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.98, x: reduceMotion ? 0 : -animations.authTransition.contentOffsetPx }}
          initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.98, x: reduceMotion ? 0 : animations.authTransition.contentOffsetPx }}
          key={`${variant}-${String(sequenceKey ?? variant)}`}
          transition={{ duration: reduceMotion ? 0 : animations.authTransition.contentDurationSeconds }}
        >
          {isVerify ? (
            children
          ) : (
            <>
              <FadeInText reduceMotion={Boolean(reduceMotion)} variant={variant} />
              {isSignup ? <SignupPreview /> : isKyb ? <KybPreview /> : <LoginPreview />}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </motion.aside>
  );
}

function FadeInText({ reduceMotion, variant }: { reduceMotion: boolean; variant: Exclude<AuthVisualProps["variant"], "verify"> }) {
  const { t } = useI18n();
  const item = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : animations.authTransition.fadeTextOffsetPx },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : animations.authTransition.fadeTextDurationSeconds },
    },
  };

  return (
    <motion.div
      animate="visible"
      initial="hidden"
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: reduceMotion ? 0 : animations.authTransition.fadeTextStaggerSeconds },
        },
      }}
    >
      <motion.p className="text-xs font-semibold uppercase tracking-[0.2em]" variants={item}>
        {t(`auth.visual.${variant}.eyebrow`)}
      </motion.p>
      <motion.h2
        className="mt-6 max-w-xl text-[clamp(2.4rem,4vw,4.6rem)] font-semibold leading-[0.9] tracking-[-0.06em]"
        variants={item}
      >
        {t(`auth.visual.${variant}.title`)}
      </motion.h2>
      <motion.p className={`mt-6 max-w-lg leading-7 ${variant === "signup" ? "text-white/60" : "text-black/60"}`} variants={item}>
        {t(`auth.visual.${variant}.description`)}
      </motion.p>
    </motion.div>
  );
}

function LoginPreview() {
  const { t } = useI18n();

  return (
    <AnimatedContent
      blur={animations.authTransition.designBlurPx}
      className="relative mt-12 rounded-(--component-radius) border border-black/10 bg-[#fffdf8]/92 p-5 shadow-(--component-shadow) backdrop-blur"
      direction="vertical"
      distance={animations.authTransition.designDistancePx}
      duration={animations.authTransition.designDurationSeconds}
      ease={animations.authTransition.designEase}
      stagger={animations.authTransition.designStaggerSeconds}
      trigger="mount"
    >
      <div className="flex items-center justify-between border-b border-black/10 pb-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-(--component-radius) bg-[#f5c451]">
            <ReceiptText className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold">{t("auth.visual.login.invoice")}</p>
            <p className="mt-0.5 text-xs text-black/45">{t("auth.visual.login.client")}</p>
          </div>
        </div>
        <span className="font-mono text-xs text-black/40">#0248</span>
      </div>
      <div className="grid grid-cols-2 gap-3 pt-4">
        <div className="rounded-(--component-radius) bg-[#f3eee3] p-4 shadow-(--component-shadow)">
          <p className="text-xs text-black/45">{t("auth.visual.login.amount")}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight">$8,420</p>
        </div>
        <div className="rounded-(--component-radius) bg-[#dff3e7] p-4 shadow-(--component-shadow)">
          <p className="text-xs text-black/45">{t("auth.visual.login.status")}</p>
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold">
            <Check className="size-4" /> {t("auth.visual.login.ready")}
          </p>
        </div>
      </div>
    </AnimatedContent>
  );
}

function SignupPreview() {
  const { t } = useI18n();
  const steps = [
    { icon: Users, key: "workspace" },
    { icon: FileCheck2, key: "records" },
    { icon: Sparkles, key: "ready" },
  ] as const;

  return (
    <AnimatedContent
      blur={animations.authTransition.designBlurPx}
      className="relative mt-12 rounded-(--component-radius) border border-black/10 bg-[#fffdf8]/92 p-5 shadow-(--component-shadow) backdrop-blur"
      direction="vertical"
      distance={animations.authTransition.designDistancePx}
      duration={animations.authTransition.designDurationSeconds}
      ease={animations.authTransition.designEase}
      stagger={animations.authTransition.designStaggerSeconds}
      trigger="mount"
    >
      <div className="flex items-center justify-between border-b border-black/10 pb-4">
        <div>
          <p className="text-sm font-semibold">{t("auth.visual.signup.cardTitle")}</p>
          <p className="mt-1 text-xs text-black/45">{t("auth.visual.signup.cardDescription")}</p>
        </div>
        <span className="rounded-full bg-[#1d1d1b] px-3 py-1 text-xs font-semibold text-white">3 / 3</span>
      </div>
      <div className="space-y-3 pt-4">
        {steps.map(({ icon: Icon, key }) => (
          <div className="flex items-center gap-3 rounded-(--component-radius) bg-[#edf7f1] p-3 shadow-(--component-shadow)" key={key}>
            <span className="grid size-9 shrink-0 place-items-center rounded-(--component-radius) bg-[#dff3e7]">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t(`auth.visual.signup.steps.${key}.title`)}</p>
              <p className="mt-0.5 truncate text-xs text-black/45">{t(`auth.visual.signup.steps.${key}.description`)}</p>
            </div>
            <span className="grid size-6 place-items-center rounded-full bg-[#1d1d1b] text-white">
              <Check className="size-3.5" />
            </span>
          </div>
        ))}
      </div>
    </AnimatedContent>
  );
}

function KybPreview() {
  const { t } = useI18n();
  const steps = [
    { icon: Building2, key: "company" },
    { icon: BadgeCheck, key: "identity" },
    { icon: ShieldCheck, key: "review" },
  ] as const;

  return (
    <AnimatedContent
      blur={animations.authTransition.designBlurPx}
      className="relative mt-12 rounded-(--component-radius) border border-black/10 bg-[#fffdf8]/92 p-5 shadow-(--component-shadow) backdrop-blur"
      direction="vertical"
      distance={animations.authTransition.designDistancePx}
      duration={animations.authTransition.designDurationSeconds}
      ease={animations.authTransition.designEase}
      stagger={animations.authTransition.designStaggerSeconds}
      trigger="mount"
    >
      <div className="flex items-center justify-between border-b border-black/10 pb-4">
        <div>
          <p className="text-sm font-semibold">{t("auth.visual.kyb.cardTitle")}</p>
          <p className="mt-1 text-xs text-black/45">{t("auth.visual.kyb.cardDescription")}</p>
        </div>
        <span className="rounded-full bg-[#1d1d1b] px-3 py-1 text-xs font-semibold text-white">KYB</span>
      </div>
      <div className="space-y-3 pt-4">
        {steps.map(({ icon: Icon, key }, index) => (
          <div className="flex items-center gap-3 rounded-(--component-radius) bg-[#f3eee3] p-3 shadow-(--component-shadow)" key={key}>
            <span className="grid size-9 shrink-0 place-items-center rounded-(--component-radius) bg-[#f5c451]">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t(`auth.visual.kyb.steps.${key}.title`)}</p>
              <p className="mt-0.5 truncate text-xs text-black/45">{t(`auth.visual.kyb.steps.${key}.description`)}</p>
            </div>
            <span className="font-mono text-xs text-black/35">0{index + 1}</span>
          </div>
        ))}
      </div>
    </AnimatedContent>
  );
}
