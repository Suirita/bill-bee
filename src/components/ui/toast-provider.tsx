"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import SwipeToast from "@/components/effects/react-bits/micro/SwipeToast";

import "./toast-provider.css";

type ToastVariant = "error" | "success";

type ToastOptions = {
  description?: string;
  duration?: number;
  actionLabel?: string;
  onAction?: () => void;
};

type ToastItem = ToastOptions & {
  id: number;
  title: string;
  variant: ToastVariant;
};

type ToastContextValue = {
  error: (title: string, options?: ToastOptions) => void;
  success: (title: string, options?: ToastOptions) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (variant: ToastVariant, title: string, options: ToastOptions = {}) => {
      nextId.current += 1;
      setToasts((current) => [
        ...current,
        {
          ...options,
          id: nextId.current,
          title,
          variant,
          duration: options.duration ?? (variant === "error" ? 5000 : 4000),
        },
      ]);
    },
    [],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      error: (title, options) => notify("error", title, options),
      success: (title, options) => notify("success", title, options),
    }),
    [notify],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" data-slot="toast-viewport">
        {toasts.map((toast) => (
          <SwipeToast
            key={toast.id}
            inline
            open
            title={toast.title}
            description={toast.description}
            icon={
              toast.variant === "success" ? (
                <CircleCheck aria-hidden="true" />
              ) : (
                <TriangleAlert aria-hidden="true" />
              )
            }
            actionLabel={toast.actionLabel}
            onAction={toast.onAction}
            onClose={() => dismiss(toast.id)}
            background="var(--popover)"
            color="var(--popover-foreground)"
            fuseColor={
              toast.variant === "success" ? "var(--primary)" : "var(--destructive)"
            }
            width={356}
            radius={12}
            slideMs={400}
            settleBounce={0.2}
            swipeDistance={40}
            duration={toast.duration}
            fuse="bottom"
            pauseOnHover
            closeButton
            className={`bill-bee-toast bill-bee-toast--${toast.variant}`}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }

  return context;
}
