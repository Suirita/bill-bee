import "server-only";

export const COLLECTIONS = {
  accounts: "accounts",
  applicationLogs: "applicationLogs",
  auditEvents: "auditEvents",
  companyProfiles: "companyProfiles",
  emailOutbox: "emailOutbox",
  members: "members",
  organizations: "organizations",
  plans: "plans",
  rateLimits: "rateLimits",
  sessions: "sessions",
  subscriptions: "subscriptions",
  users: "users",
  verifications: "verifications",
} as const;
