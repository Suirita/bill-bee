import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";
import type { VerificationPurpose } from "@/server/domain/verification";

export type EmailOutboxItem = MutableDocument & {
  attempts: number;
  id: Id;
  lastErrorCode: string | null;
  payload: {
    challengeId: Id;
    code: string;
    purpose: VerificationPurpose;
  };
  processedAt: Date | null;
  recipient: string;
};
