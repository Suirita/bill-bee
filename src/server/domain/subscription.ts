import type { Id } from "@/server/domain/id";
import type { MutableDocument } from "@/server/domain/mutable-document";

export type SubscriptionStatus =
  | "INCOMPLETE"
  | "TRIALING"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELLED"
  | "EXPIRED";

export type Subscription = MutableDocument & {
  billingProvider: {
    customerId: string;
    name: string;
    subscriptionId: string;
  } | null;
  cancelAtPeriodEnd: boolean;
  cancelledAt: Date | null;
  currentPeriodEnd: Date | null;
  currentPeriodStart: Date;
  endedAt: Date | null;
  id: Id;
  organizationId: Id;
  planId: Id;
  priceSnapshot: {
    Price: number;
    planCode: string;
    planName: string;
  };
  selectedByUserId: Id;
  startsAt: Date;
  status: SubscriptionStatus;
};
