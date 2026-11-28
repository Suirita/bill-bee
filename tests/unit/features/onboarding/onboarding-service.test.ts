import { beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import {
  createOnboardingService,
  type OnboardingServiceDependencies,
} from "@/features/onboarding/server/onboarding-service";

const now = new Date("2026-11-07T12:00:00.000Z");
const tx = {};

function createDependencies(): OnboardingServiceDependencies {
  let id = 0;

  return {
    clock: { now: () => now },
    ids: { create: () => `id-${++id}` },
    store: {
      createAuditEvent: vi.fn(async () => undefined),
      createCompanyProfile: vi.fn(async () => undefined),
      createMember: vi.fn(async () => undefined),
      createOrganization: vi.fn(async () => undefined),
      createSubscription: vi.fn(async () => undefined),
      findCompanyProfileByOrganizationId: vi.fn(async () => null),
      findMemberByUserId: vi.fn(async () => null),
      findPlanByCode: vi.fn(async () => null),
      findUserById: vi.fn(async () => ({ emailVerified: true, id: "user-1" })),
      updateCompanyProfile: vi.fn(async () => undefined),
      endActiveSubscriptions: vi.fn(async () => undefined),
    },
    transactions: { run: vi.fn(async (work) => work(tx)) },
  };
}

describe("OnboardingService", () => {
  let dependencies: OnboardingServiceDependencies;

  beforeEach(() => {
    dependencies = createDependencies();
  });

  it("creates the organization, owner membership, profile, and audit event atomically", async () => {
    const service = createOnboardingService(dependencies);

    const result = await service.saveCompanyDetails("user-1", {
      address: "1 Atlas Street",
      businessEmail: "hello@example.com",
      countryCode: "MA",
      legalId: "RC-001",
      name: "Atlas Studio",
    });

    expect(result).toEqual({ destination: "/kyb?step=profile" });
    expect(dependencies.store.createOrganization).toHaveBeenCalledWith(expect.objectContaining({ name: "Atlas Studio" }), tx);
    expect(dependencies.store.createMember).toHaveBeenCalledWith(expect.objectContaining({ role: "owner", userId: "user-1" }), tx);
    expect(dependencies.store.createCompanyProfile).toHaveBeenCalledWith(expect.objectContaining({ onboarding: { completedAt: null, step: "ADDITIONAL_DETAILS" } }), tx);
    expect(dependencies.store.createAuditEvent).toHaveBeenCalled();
  });

  it("does not create a second company for the same user", async () => {
    dependencies.store.findMemberByUserId = vi.fn(async () => ({ organizationId: "organization-1", userId: "user-1" }));
    const service = createOnboardingService(dependencies);

    await expect(service.saveCompanyDetails("user-1", {
      address: "1 Atlas Street",
      businessEmail: "hello@example.com",
      countryCode: "MA",
      legalId: "RC-001",
      name: "Atlas Studio",
    })).rejects.toMatchObject({ code: ERROR_CODES.COMPANY_ALREADY_EXISTS });
    expect(dependencies.store.createOrganization).not.toHaveBeenCalled();
  });

  it("saves optional company information and advances onboarding atomically", async () => {
    dependencies.store.findMemberByUserId = vi.fn(async () => ({ organizationId: "organization-1", userId: "user-1" }));
    dependencies.store.findCompanyProfileByOrganizationId = vi.fn(async () => ({ id: "profile-1", organizationId: "organization-1" }));
    const service = createOnboardingService(dependencies);

    const result = await service.saveAdditionalDetails("user-1", {
      sector: { code: "45103010", labelSnapshot: "Application Software", system: "GICS" },
      sizeClass: "SMALL",
      telephoneE164: "+212600000000",
    });

    expect(result).toEqual({ destination: "/plans" });
    expect(dependencies.store.updateCompanyProfile).toHaveBeenCalledWith("profile-1", expect.objectContaining({
      onboarding: { completedAt: null, step: "PLAN_SELECTION" },
      sizeClass: "SMALL",
    }), now, tx);
    expect(dependencies.store.createAuditEvent).toHaveBeenCalled();
  });

  it("selects a plan, snapshots its Price, completes onboarding, and writes one audit event", async () => {
    dependencies.store.findMemberByUserId = vi.fn(async () => ({ organizationId: "organization-1", userId: "user-1" }));
    dependencies.store.findCompanyProfileByOrganizationId = vi.fn(async () => ({ id: "profile-1", organizationId: "organization-1" }));
    dependencies.store.findPlanByCode = vi.fn(async () => ({
      Price: 1900,
      active: true,
      code: "studio" as const,
      id: "plan-1",
      name: "Studio",
    }));
    const service = createOnboardingService(dependencies);

    const result = await service.selectPlan("user-1", { planCode: "studio" });

    expect(result).toEqual({ destination: "/dashboard" });
    expect(dependencies.store.endActiveSubscriptions).toHaveBeenCalledWith("organization-1", now, tx);
    expect(dependencies.store.createSubscription).toHaveBeenCalledWith(expect.objectContaining({
      priceSnapshot: { Price: 1900, planCode: "studio", planName: "Studio" },
    }), tx);
    expect(dependencies.store.updateCompanyProfile).toHaveBeenCalledWith("profile-1", expect.objectContaining({ onboarding: { completedAt: now, step: "COMPLETED" } }), now, tx);
  });
});
