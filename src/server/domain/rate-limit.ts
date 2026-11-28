import type { Id } from "@/server/domain/id";

export type RateLimit = {
  count: number;
  expiresAt: Date;
  id: Id;
  key: string;
  lastRequest: number;
};
