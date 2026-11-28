import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";

export type CompanySize = "MICRO" | "SMALL" | "MEDIUM" | "LARGE";

export type OnboardingStep =
  | "ADDITIONAL_DETAILS"
  | "COMPANY_DETAILS"
  | "PLAN_SELECTION"
  | "COMPLETED";

export type CompanyProfile = MutableDocument & {
  businessEmail: string;
  businessEmailNormalized: string;
  countryCode: string;
  id: Id;
  legalId: string;
  legalIdNormalized: string;
  legalName: string;
  onboarding: {
    completedAt: Date | null;
    step: OnboardingStep;
  };
  organizationId: Id;
  registeredAddress: {
    city: string | null;
    formatted: string;
    line1: string | null;
    line2: string | null;
    postalCode: string | null;
    region: string | null;
  };
  sector: {
    code: string;
    labelSnapshot: string;
    system: "GICS";
  } | null;
  sizeClass: CompanySize | null;
  telephoneE164: string | null;
};
