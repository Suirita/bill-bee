"use client";

import { createContext, useContext } from "react";

export type KybStep = 1 | 2;

type AuthFlowContextValue = {
  kybStep: KybStep;
  setKybStep: (step: KybStep) => void;
};

export const AuthFlowContext = createContext<AuthFlowContextValue | null>(null);

export function useAuthFlow() {
  const context = useContext(AuthFlowContext);

  if (!context) {
    throw new Error("useAuthFlow must be used inside AuthShell");
  }

  return context;
}
