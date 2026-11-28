import type { JSX } from "react";

export type CodeSlotsStatus = "idle" | "success" | "error";

export type CodeSlotsProps = {
  accentColor?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
  bounce?: number;
  caret?: boolean;
  cascade?: number;
  className?: string;
  dangerColor?: string;
  defaultValue?: string;
  digitColor?: string;
  disabled?: boolean;
  gap?: number;
  inkColor?: string;
  length?: number;
  mask?: boolean;
  onChange?: (code: string) => void;
  onComplete?: (code: string) => void | Promise<void>;
  radius?: number;
  rise?: number;
  settle?: number;
  slotColor?: string;
  slotSize?: number;
  status?: CodeSlotsStatus;
  value?: string;
};

export default function CodeSlots(props: CodeSlotsProps): JSX.Element;
