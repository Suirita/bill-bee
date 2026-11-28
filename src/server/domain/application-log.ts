import type { Id } from "@/server/domain/id";

export type ApplicationLog = {
  context: Record<string, unknown>;
  createdAt: Date;
  error: {
    message: string;
    name: string;
    stack: string | null;
  } | null;
  expiresAt: Date;
  id: Id;
  level: "DEBUG" | "INFO" | "WARN" | "ERROR" | "FATAL";
  message: string;
  organizationId: Id | null;
  requestId: string | null;
  service: "web" | "worker";
  userId: Id | null;
};
