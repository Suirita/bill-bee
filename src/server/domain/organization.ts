import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";

export type Organization = MutableDocument & {
  id: Id;
  name: string;
  slug: string;
};
