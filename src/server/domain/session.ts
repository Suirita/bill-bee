import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";

export type Session = MutableDocument & {
  expiresAt: Date;
  id: Id;
  ipAddress: string | null;
  tokenHash: string;
  userAgent: string | null;
  userId: Id;
};
