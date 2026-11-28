"use client";

import { ArrowRight } from "lucide-react";
import type { MouseEventHandler } from "react";

import AuthTransitionLink from "@/features/auth/components/auth-transition-link";
import { cn } from "@/lib/utils";

type CreativeCtaProps = {
  className?: string;
  compact?: boolean;
  href?: string;
  label: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

export default function CreativeCta({
  className,
  compact = false,
  href = "/login",
  label,
  onClick,
}: CreativeCtaProps) {
  return (
    <AuthTransitionLink
      className={cn(
        "group relative inline-grid cursor-pointer place-items-center overflow-hidden rounded-(--component-radius) border border-black/15 bg-white font-semibold text-black shadow-(--component-shadow) outline-none transition-[background-color,border-color,color] duration-(--motion-emphasized) ease-(--motion-ease-out) focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 dark:border-white/15 dark:bg-[#24241f] dark:text-[#fffaf0] dark:focus-visible:ring-white dark:focus-visible:ring-offset-[#121210]",
        compact ? "h-11 min-w-36 px-4 text-sm" : "h-13 min-w-44 px-6",
        className,
      )}
      href={href}
      onClick={onClick}
    >
      <span className="relative z-20 inline-block transition-[transform,opacity] duration-(--motion-emphasized) ease-(--motion-ease-out) group-hover:translate-x-10 group-hover:opacity-0 group-focus-visible:translate-x-10 group-focus-visible:opacity-0">
        {label}
      </span>

      <span className="absolute inset-0 z-30 flex translate-x-10 items-center justify-center gap-2 text-[#1d1d1b] opacity-0 transition-[transform,opacity,color] duration-(--motion-emphasized) ease-(--motion-ease-out) group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
        <span>{label}</span>
        <ArrowRight className="size-4 transition-transform duration-(--motion-emphasized) group-hover:translate-x-1 group-focus-visible:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1 rtl:group-focus-visible:-translate-x-1" />
      </span>

      <span
        className="absolute inset-0 z-10 bg-[#f5c451] [clip-path:circle(4px_at_16px_50%)] transition-[clip-path] duration-(--motion-emphasized) ease-(--motion-ease-out) group-hover:[clip-path:circle(150%_at_16px_50%)] group-focus-visible:[clip-path:circle(150%_at_16px_50%)]"
      />
    </AuthTransitionLink>
  );
}
