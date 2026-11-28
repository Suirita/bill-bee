"use client";

import type { ComponentProps, MouseEvent } from "react";
import Link from "next/link";

import { useAuthPageTransition } from "@/features/auth/components/auth-page-transition";

type AuthTransitionLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
};

export default function AuthTransitionLink({ href, onClick, target, ...props }: AuthTransitionLinkProps) {
  const { startAuthTransition } = useAuthPageTransition();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      target === "_blank"
    ) {
      return;
    }

    const origin = event.detail === 0 ? undefined : { x: event.clientX, y: event.clientY };
    if (startAuthTransition(href, origin)) event.preventDefault();
  };

  return <Link {...props} href={href} onClick={handleClick} target={target} />;
}
