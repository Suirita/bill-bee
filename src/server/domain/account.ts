import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";

export type Account = MutableDocument & {
  id: Id;
  passwordHash: string;
  userId: Id;
};
