import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";

export type User = MutableDocument & {
  email: string;
  emailNormalized: string;
  emailVerified: boolean;
  id: Id;
  name: string;
};
