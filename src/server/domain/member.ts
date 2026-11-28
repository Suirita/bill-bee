import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";

export type MemberRole = "owner" | "admin" | "member" | "accountant";

export type Member = MutableDocument & {
  id: Id;
  organizationId: Id;
  role: MemberRole;
  userId: Id;
};
