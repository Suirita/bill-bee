import type { Id } from "@/server/domain/id";

export type AuditEvent = {
  action: string;
  actorType: "USER" | "SYSTEM";
  actorUserId: Id | null;
  changes: Array<{
    after?: unknown;
    before?: unknown;
    operation: "ADD" | "REMOVE" | "REPLACE";
    path: string;
  }>;
  createdAt: Date;
  id: Id;
  metadata: Record<string, unknown>;
  organizationId: Id;
  requestId: string | null;
  resourceId: string;
  resourceType:
    | "COMPANY"
    | "DOCUMENT"
    | "EXPENSE"
    | "INVOICE"
    | "MEMBER"
    | "PLAN"
    | "QUOTE"
    | "SUBSCRIPTION";
};
