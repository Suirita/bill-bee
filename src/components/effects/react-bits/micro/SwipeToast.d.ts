import type { JSX, ReactNode } from "react";

export type SwipeToastCloseReason =
  | "timeout"
  | "swipe"
  | "escape"
  | "action"
  | "close"
  | "programmatic";

export type SwipeToastProps = {
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  actionLabel?: ReactNode;
  onAction?: () => void;
  open?: boolean;
  onClose?: (reason: SwipeToastCloseReason) => void;
  background?: string;
  color?: string;
  fuseColor?: string;
  width?: number;
  radius?: number;
  slideMs?: number;
  settleBounce?: number;
  swipeDistance?: number;
  duration?: number;
  fuse?: "top" | "bottom" | "none";
  pauseOnHover?: boolean;
  closeButton?: boolean;
  inline?: boolean;
  dismissible?: boolean;
  className?: string;
};

export default function SwipeToast(props: SwipeToastProps): JSX.Element;
