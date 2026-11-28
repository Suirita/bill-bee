import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";

export type VerificationPurpose = "EMAIL_CONFIRMATION" | "PASSWORD_RESET";

export type Verification = MutableDocument & {
  attempts: number;
  codeHash: string;
  consumedAt: Date | null;
  expiresAt: Date;
  id: Id;
  identifier: string;
  purpose: VerificationPurpose;
  userId: Id;
};
