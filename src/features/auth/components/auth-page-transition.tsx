"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";

import { animations } from "@/lib/animation-config";
import en from "@/i18n/messages/en.json";

type TransitionOrigin = {
  x: number;
  y: number;
};

type AuthPageTransitionContextValue = {
  startAuthTransition: (href: string, origin?: TransitionOrigin) => boolean;
};

type TransitionState = {
  href: string;
  origin: TransitionOrigin;
  phase: "idle" | "covering" | "covered" | "revealing";
};

const AUTH_PATHS = ["/login", "/signup", "/verify", "/kyb", "/plans"];
const AuthPageTransitionContext = createContext<AuthPageTransitionContextValue | null>(null);

const idleState: TransitionState = {
  href: "",
  origin: { x: 0, y: 0 },
  phase: "idle",
};

export function useAuthPageTransition() {
  const context = useContext(AuthPageTransitionContext);
  if (!context) throw new Error("useAuthPageTransition must be used inside AuthPageTransitionProvider");
  return context;
}

export default function AuthPageTransitionProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const coveredAt = useRef(0);
  const [transition, setTransition] = useState<TransitionState>(idleState);
  const isAuthRoute = AUTH_PATHS.includes(pathname);
  const ease = animations.authPageWipe.ease as [number, number, number, number];
  const expandedClip = `circle(${animations.authPageWipe.radiusVmax}vmax at ${transition.origin.x}px ${transition.origin.y}px)`;
  const collapsedClip = `circle(0px at ${transition.origin.x}px ${transition.origin.y}px)`;

  const startAuthTransition = useCallback(
    (href: string, origin?: TransitionOrigin) => {
      if (isAuthRoute || transition.phase !== "idle") return false;

      const nextOrigin = origin ?? {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
      };

      router.prefetch(href);
      setTransition({ href, origin: nextOrigin, phase: "covering" });
      return true;
    },
    [isAuthRoute, router, transition.phase],
  );

  useEffect(() => {
    const targetPath = transition.href.split(/[?#]/, 1)[0];
    if (transition.phase !== "covered" || pathname !== targetPath) return undefined;

    const elapsed = performance.now() - coveredAt.current;
    const remainingHold = Math.max(0, animations.authPageWipe.logoMinimumHoldMs - elapsed);
    const timer = window.setTimeout(() => {
      setTransition((current) => ({ ...current, phase: "revealing" }));
    }, remainingHold);

    return () => window.clearTimeout(timer);
  }, [pathname, transition.href, transition.phase]);

  const handleAnimationComplete = () => {
    if (transition.phase === "covering") {
      coveredAt.current = performance.now();
      setTransition((current) => ({ ...current, phase: "covered" }));
      router.push(transition.href);
    } else if (transition.phase === "revealing") {
      setTransition(idleState);
    }
  };

  const isVisible = transition.phase !== "idle";
  const clipPath = transition.phase === "covering" || transition.phase === "covered" ? expandedClip : collapsedClip;

  return (
    <AuthPageTransitionContext.Provider value={{ startAuthTransition }}>
      {children}
      {isVisible ? (
        <motion.div
          animate={{ clipPath }}
          aria-hidden="true"
          className="pointer-events-auto fixed inset-0 z-9999 overflow-hidden bg-[#f5c451]"
          initial={{ clipPath: collapsedClip }}
          onAnimationComplete={handleAnimationComplete}
          transition={{
            duration: reduceMotion ? 0 : animations.authPageWipe.durationSeconds,
            ease,
          }}
        >
          <div className="honeycomb-pattern honeycomb-pattern--ink absolute inset-0" />
          <AnimatePresence>
            {transition.phase === "covered" ? (
              <motion.div
                animate={
                  reduceMotion
                    ? { opacity: 1, scale: 1 }
                    : {
                        opacity: 1,
                        scale: [1, animations.authPageWipe.logoPulseScale, 1],
                      }
                }
                className="absolute inset-0 z-10 grid place-items-center"
                exit={{ opacity: 0, scale: 0.96 }}
                initial={{ opacity: 0, scale: 0.92 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : {
                        opacity: { duration: 0.16 },
                        scale: {
                          duration: animations.authPageWipe.logoPulseDurationSeconds,
                          ease: "easeInOut",
                          repeat: Infinity,
                        },
                      }
                }
              >
                <span className="grid size-20 place-items-center rounded-(--component-radius) border-2 border-[#1d1d1b] bg-[#f5c451] text-4xl font-black text-[#1d1d1b] shadow-(--component-shadow)">
                  {en.brand.mark}
                </span>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      ) : null}
    </AuthPageTransitionContext.Provider>
  );
}
