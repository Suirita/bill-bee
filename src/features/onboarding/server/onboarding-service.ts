import "server-only";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import type { TransactionContext, TransactionRunner } from "@/server/database/transaction";
import type { AuditEvent } from "@/server/domain/audit-event";
import type { CompanyProfile } from "@/server/domain/company-profile";
import type { Member } from "@/server/domain/member";
import type { Organization } from "@/server/domain/organization";
import type { Plan } from "@/server/domain/plan";
import type { Subscription } from "@/server/domain/subscription";
import { ApplicationError } from "@/server/errors/application-error";
import {
  additionalCompanyDetailsSchema,
  companyDetailsSchema,
  planSelectionSchema,
} from "@/features/onboarding/server/onboarding-schemas";
import { parseInput } from "@/server/validation/parse-input";

type Clock = { now(): Date };
type IdGenerator = { create(): string };

type OnboardingStore = {
  createAuditEvent(event: AuditEvent, transaction: TransactionContext): Promise<void>;
  createCompanyProfile(profile: CompanyProfile, transaction: TransactionContext): Promise<void>;
  createMember(member: Member, transaction: TransactionContext): Promise<void>;
  createOrganization(organization: Organization, transaction: TransactionContext): Promise<void>;
  createSubscription(subscription: Subscription, transaction: TransactionContext): Promise<void>;
  endActiveSubscriptions(organizationId: string, endedAt: Date, transaction: TransactionContext): Promise<void>;
  findCompanyProfileByOrganizationId(organizationId: string, transaction: TransactionContext): Promise<(Pick<CompanyProfile, "id" | "organizationId"> & Partial<Pick<CompanyProfile, "onboarding">>) | null>;
  findMemberByUserId(userId: string, transaction: TransactionContext): Promise<(Pick<Member, "organizationId" | "userId">) | null>;
  findPlanByCode(code: string, transaction: TransactionContext): Promise<(Pick<Plan, "Price" | "active" | "code" | "id" | "name">) | null>;
  findUserById(userId: string, transaction: TransactionContext): Promise<{ emailVerified: boolean; id: string } | null>;
  updateCompanyProfile(
    profileId: string,
    update: Partial<Pick<CompanyProfile, "onboarding" | "sector" | "sizeClass" | "telephoneE164">>,
    updatedAt: Date,
    transaction: TransactionContext,
  ): Promise<void>;
};

export type OnboardingServiceDependencies = {
  clock: Clock;
  ids: IdGenerator;
  store: OnboardingStore;
  transactions: TransactionRunner;
};

function normalizeLegalId(value: string) {
  return value.normalize("NFKC").replace(/\s+/g, "").toUpperCase();
}

function slugify(value: string, suffix: string) {
  const base = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return `${base || "company"}-${suffix.slice(-8).toLowerCase()}`;
}

export function createOnboardingService(dependencies: OnboardingServiceDependencies) {
  return {
    async saveCompanyDetails(userId: string, rawInput: unknown) {
      const input = parseInput(companyDetailsSchema, rawInput);
      const now = dependencies.clock.now();

      return dependencies.transactions.run(async (transaction) => {
        const user = await dependencies.store.findUserById(userId, transaction);
        if (!user?.emailVerified) {
          throw new ApplicationError(ERROR_CODES.AUTH_UNAUTHENTICATED, 401);
        }
        if (await dependencies.store.findMemberByUserId(userId, transaction)) {
          throw new ApplicationError(ERROR_CODES.COMPANY_ALREADY_EXISTS, 409);
        }

        const organizationId = dependencies.ids.create();
        const memberId = dependencies.ids.create();
        const profileId = dependencies.ids.create();
        const base = { createdAt: now, deletedAt: null, updatedAt: now };
        const organization: Organization = {
          ...base,
          id: organizationId,
          name: input.name,
          slug: slugify(input.name, organizationId),
        };
        const member: Member = {
          ...base,
          id: memberId,
          organizationId,
          role: "owner",
          userId,
        };
        const profile: CompanyProfile = {
          ...base,
          businessEmail: input.businessEmail,
          businessEmailNormalized: input.businessEmail,
          countryCode: input.countryCode,
          id: profileId,
          legalId: input.legalId,
          legalIdNormalized: normalizeLegalId(input.legalId),
          legalName: input.name,
          onboarding: { completedAt: null, step: "ADDITIONAL_DETAILS" },
          organizationId,
          registeredAddress: {
            city: null,
            formatted: input.address,
            line1: null,
            line2: null,
            postalCode: null,
            region: null,
          },
          sector: null,
          sizeClass: null,
          telephoneE164: null,
        };
        const audit: AuditEvent = {
          action: "company.created",
          actorType: "USER",
          actorUserId: userId,
          changes: [{ after: { countryCode: input.countryCode, legalName: input.name }, operation: "ADD", path: "/" }],
          createdAt: now,
          id: dependencies.ids.create(),
          metadata: {},
          organizationId,
          requestId: null,
          resourceId: profileId,
          resourceType: "COMPANY",
        };

        await dependencies.store.createOrganization(organization, transaction);
        await dependencies.store.createMember(member, transaction);
        await dependencies.store.createCompanyProfile(profile, transaction);
        await dependencies.store.createAuditEvent(audit, transaction);

        return { destination: "/kyb?step=profile" };
      });
    },

    async saveAdditionalDetails(userId: string, rawInput: unknown) {
      const input = parseInput(additionalCompanyDetailsSchema, rawInput);
      const now = dependencies.clock.now();

      return dependencies.transactions.run(async (transaction) => {
        const member = await dependencies.store.findMemberByUserId(userId, transaction);
        if (!member) throw new ApplicationError(ERROR_CODES.COMPANY_NOT_FOUND, 404);
        const profile = await dependencies.store.findCompanyProfileByOrganizationId(member.organizationId, transaction);
        if (!profile) throw new ApplicationError(ERROR_CODES.COMPANY_NOT_FOUND, 404);

        const update = {
          onboarding: { completedAt: null, step: "PLAN_SELECTION" as const },
          sector: input.sector ?? null,
          sizeClass: input.sizeClass ?? null,
          telephoneE164: input.telephoneE164 ?? null,
        };
        await dependencies.store.updateCompanyProfile(profile.id, update, now, transaction);
        await dependencies.store.createAuditEvent({
          action: "company.additional_details.updated",
          actorType: "USER",
          actorUserId: userId,
          changes: [{ after: update, operation: "REPLACE", path: "/additionalDetails" }],
          createdAt: now,
          id: dependencies.ids.create(),
          metadata: {},
          organizationId: member.organizationId,
          requestId: null,
          resourceId: profile.id,
          resourceType: "COMPANY",
        }, transaction);

        return { destination: "/plans" };
      });
    },

    async selectPlan(userId: string, rawInput: unknown) {
      const input = parseInput(planSelectionSchema, rawInput);
      const now = dependencies.clock.now();

      return dependencies.transactions.run(async (transaction) => {
        const member = await dependencies.store.findMemberByUserId(userId, transaction);
        if (!member) throw new ApplicationError(ERROR_CODES.COMPANY_NOT_FOUND, 404);
        const profile = await dependencies.store.findCompanyProfileByOrganizationId(member.organizationId, transaction);
        if (!profile) throw new ApplicationError(ERROR_CODES.COMPANY_NOT_FOUND, 404);
        const plan = await dependencies.store.findPlanByCode(input.planCode, transaction);
        if (!plan?.active) throw new ApplicationError(ERROR_CODES.PLAN_NOT_FOUND, 404);

        const subscriptionId = dependencies.ids.create();
        const subscription: Subscription = {
          billingProvider: null,
          cancelAtPeriodEnd: false,
          cancelledAt: null,
          createdAt: now,
          currentPeriodEnd: null,
          currentPeriodStart: now,
          deletedAt: null,
          endedAt: null,
          id: subscriptionId,
          organizationId: member.organizationId,
          planId: plan.id,
          priceSnapshot: { Price: plan.Price, planCode: plan.code, planName: plan.name },
          selectedByUserId: userId,
          startsAt: now,
          status: "ACTIVE",
          updatedAt: now,
        };
        const onboarding = { completedAt: now, step: "COMPLETED" as const };

        await dependencies.store.endActiveSubscriptions(member.organizationId, now, transaction);
        await dependencies.store.createSubscription(subscription, transaction);
        await dependencies.store.updateCompanyProfile(profile.id, { onboarding }, now, transaction);
        await dependencies.store.createAuditEvent({
          action: "subscription.plan.selected",
          actorType: "USER",
          actorUserId: userId,
          changes: [{ after: subscription.priceSnapshot, operation: "ADD", path: "/plan" }],
          createdAt: now,
          id: dependencies.ids.create(),
          metadata: {},
          organizationId: member.organizationId,
          requestId: null,
          resourceId: subscriptionId,
          resourceType: "SUBSCRIPTION",
        }, transaction);

        return { destination: "/dashboard" };
      });
    },
  };
}
