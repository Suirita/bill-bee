import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";

export type PlanCode = "starter" | "studio" | "business";

export type Plan = MutableDocument & {
  /** Integer USD cents; billing is always monthly. */
  Price: number;
  active: boolean;
  code: PlanCode;
  featureKeys: string[];
  id: Id;
  limits: {
    clients: number | null;
    documentsPerMonth: number | null;
    members: number | null;
    storageBytes: number | null;
  };
  name: string;
  sortOrder: number;
};
