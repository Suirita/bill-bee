import "server-only";

import type { ClientSession, Db, Filter, UpdateFilter } from "mongodb";

import { COLLECTIONS } from "@/server/database/collections";
import type { TransactionContext } from "@/server/database/transaction";
import type { Account } from "@/server/domain/account";
import type { AuditEvent } from "@/server/domain/audit-event";
import type { CompanyProfile } from "@/server/domain/company-profile";
import type { EmailOutboxItem } from "@/server/domain/email-outbox-item";
import type { Member } from "@/server/domain/member";
import type { Organization } from "@/server/domain/organization";
import type { Plan } from "@/server/domain/plan";
import type { Session } from "@/server/domain/session";
import type { Subscription } from "@/server/domain/subscription";
import type { User } from "@/server/domain/user";
import type { Verification } from "@/server/domain/verification";

function sessionOf(transaction: TransactionContext) {
  return transaction as ClientSession;
}

function assertChanged(count: number, operation: string) {
  if (count !== 1) throw new Error(`${operation} did not modify exactly one document`);
}

export class MongoStore {
  constructor(private readonly db: Db) {}

  async findUserByEmail(emailNormalized: string, transaction: TransactionContext) {
    return this.db.collection<User>(COLLECTIONS.users).findOne(
      { deletedAt: null, emailNormalized },
      { projection: { email: 1, emailVerified: 1, id: 1 }, session: sessionOf(transaction) },
    );
  }

  async findUserById(userId: string, transaction?: TransactionContext) {
    return this.db.collection<User>(COLLECTIONS.users).findOne(
      { deletedAt: null, id: userId },
      {
        projection: { email: 1, emailVerified: 1, id: 1 },
        ...(transaction ? { session: sessionOf(transaction) } : {}),
      },
    );
  }

  async createUser(user: User, transaction: TransactionContext) {
    await this.db.collection<User>(COLLECTIONS.users).insertOne(user, { session: sessionOf(transaction) });
  }

  async markEmailVerified(userId: string, verifiedAt: Date, transaction: TransactionContext) {
    const result = await this.db.collection<User>(COLLECTIONS.users).updateOne(
      { deletedAt: null, id: userId },
      { $set: { emailVerified: true, updatedAt: verifiedAt } },
      { session: sessionOf(transaction) },
    );
    assertChanged(result.modifiedCount, "markEmailVerified");
  }

  async createAccount(account: Account, transaction: TransactionContext) {
    await this.db.collection<Account>(COLLECTIONS.accounts).insertOne(account, { session: sessionOf(transaction) });
  }

  async findAccountByUserId(userId: string, transaction: TransactionContext) {
    return this.db.collection<Account>(COLLECTIONS.accounts).findOne(
      { deletedAt: null, userId },
      { projection: { passwordHash: 1, userId: 1 }, session: sessionOf(transaction) },
    );
  }

  async updateAccountPassword(userId: string, passwordHash: string, updatedAt: Date, transaction: TransactionContext) {
    const result = await this.db.collection<Account>(COLLECTIONS.accounts).updateOne(
      { deletedAt: null, userId },
      { $set: { passwordHash, updatedAt } },
      { session: sessionOf(transaction) },
    );
    assertChanged(result.modifiedCount, "updateAccountPassword");
  }

  async createSession(session: Session, transaction: TransactionContext) {
    await this.db.collection<Session>(COLLECTIONS.sessions).insertOne(session, { session: sessionOf(transaction) });
  }

  async findSessionByTokenHash(tokenHash: string) {
    return this.db.collection<Session>(COLLECTIONS.sessions).findOne(
      { deletedAt: null, tokenHash },
      { projection: { expiresAt: 1, id: 1, tokenHash: 1, userId: 1 } },
    );
  }

  async deleteSessionByTokenHash(tokenHash: string, transaction: TransactionContext) {
    await this.db.collection<Session>(COLLECTIONS.sessions).deleteOne(
      { tokenHash },
      { session: sessionOf(transaction) },
    );
  }

  async deleteSessionsByUserId(userId: string, transaction: TransactionContext) {
    await this.db.collection<Session>(COLLECTIONS.sessions).deleteMany(
      { userId },
      { session: sessionOf(transaction) },
    );
  }

  async createVerification(verification: Verification, transaction: TransactionContext) {
    await this.db.collection<Verification>(COLLECTIONS.verifications).insertOne(verification, { session: sessionOf(transaction) });
  }

  async findVerificationById(id: string, transaction: TransactionContext) {
    return this.db.collection<Verification>(COLLECTIONS.verifications).findOne(
      { deletedAt: null, id },
      { session: sessionOf(transaction) },
    );
  }

  async incrementVerificationAttempts(id: string, transaction: TransactionContext) {
    const result = await this.db.collection<Verification>(COLLECTIONS.verifications).updateOne(
      { consumedAt: null, deletedAt: null, id },
      { $inc: { attempts: 1 }, $set: { updatedAt: new Date() } },
      { session: sessionOf(transaction) },
    );
    assertChanged(result.modifiedCount, "incrementVerificationAttempts");
  }

  async consumeVerification(id: string, consumedAt: Date, transaction: TransactionContext) {
    const result = await this.db.collection<Verification>(COLLECTIONS.verifications).updateOne(
      { consumedAt: null, deletedAt: null, id },
      { $set: { consumedAt, updatedAt: consumedAt } },
      { session: sessionOf(transaction) },
    );
    assertChanged(result.modifiedCount, "consumeVerification");
  }

  async revokeVerification(id: string, revokedAt: Date, transaction: TransactionContext) {
    const result = await this.db.collection<Verification>(COLLECTIONS.verifications).updateOne(
      { consumedAt: null, deletedAt: null, id },
      { $set: { consumedAt: revokedAt, deletedAt: revokedAt, updatedAt: revokedAt } },
      { session: sessionOf(transaction) },
    );
    assertChanged(result.modifiedCount, "revokeVerification");
  }

  async createEmailOutboxItem(item: EmailOutboxItem, transaction: TransactionContext) {
    await this.db.collection<EmailOutboxItem>(COLLECTIONS.emailOutbox).insertOne(item, { session: sessionOf(transaction) });
  }

  async getOnboardingDestination(userId: string, transaction?: TransactionContext) {
    const member = await this.findMemberByUserId(userId, transaction);
    if (!member) return "/kyb";
    const profile = await this.findCompanyProfileByOrganizationId(member.organizationId, transaction);
    if (!profile) return "/kyb";

    switch (profile.onboarding?.step) {
      case "ADDITIONAL_DETAILS":
        return "/kyb?step=profile";
      case "PLAN_SELECTION":
        return "/plans";
      case "COMPLETED":
        return "/dashboard";
      default:
        return "/kyb";
    }
  }

  async createOrganization(organization: Organization, transaction: TransactionContext) {
    await this.db.collection<Organization>(COLLECTIONS.organizations).insertOne(organization, { session: sessionOf(transaction) });
  }

  async createMember(member: Member, transaction: TransactionContext) {
    await this.db.collection<Member>(COLLECTIONS.members).insertOne(member, { session: sessionOf(transaction) });
  }

  async findMemberByUserId(userId: string, transaction?: TransactionContext) {
    return this.db.collection<Member>(COLLECTIONS.members).findOne(
      { deletedAt: null, userId },
      {
        projection: { organizationId: 1, userId: 1 },
        ...(transaction ? { session: sessionOf(transaction) } : {}),
      },
    );
  }

  async createCompanyProfile(profile: CompanyProfile, transaction: TransactionContext) {
    await this.db.collection<CompanyProfile>(COLLECTIONS.companyProfiles).insertOne(profile, { session: sessionOf(transaction) });
  }

  async findCompanyProfileByOrganizationId(organizationId: string, transaction?: TransactionContext) {
    return this.db.collection<CompanyProfile>(COLLECTIONS.companyProfiles).findOne(
      { deletedAt: null, organizationId },
      {
        projection: { id: 1, onboarding: 1, organizationId: 1 },
        ...(transaction ? { session: sessionOf(transaction) } : {}),
      },
    );
  }

  async updateCompanyProfile(
    profileId: string,
    update: Partial<Pick<CompanyProfile, "onboarding" | "sector" | "sizeClass" | "telephoneE164">>,
    updatedAt: Date,
    transaction: TransactionContext,
  ) {
    const result = await this.db.collection<CompanyProfile>(COLLECTIONS.companyProfiles).updateOne(
      { deletedAt: null, id: profileId },
      { $set: { ...update, updatedAt } } as UpdateFilter<CompanyProfile>,
      { session: sessionOf(transaction) },
    );
    assertChanged(result.modifiedCount, "updateCompanyProfile");
  }

  async findPlanByCode(code: string, transaction: TransactionContext) {
    return this.db.collection<Plan>(COLLECTIONS.plans).findOne(
      { active: true, code: code as Plan["code"], deletedAt: null },
      { projection: { Price: 1, active: 1, code: 1, id: 1, name: 1 }, session: sessionOf(transaction) },
    );
  }

  async endActiveSubscriptions(organizationId: string, endedAt: Date, transaction: TransactionContext) {
    const filter: Filter<Subscription> = {
      deletedAt: null,
      organizationId,
      status: { $in: ["TRIALING", "ACTIVE", "PAST_DUE"] },
    };
    await this.db.collection<Subscription>(COLLECTIONS.subscriptions).updateMany(
      filter,
      { $set: { cancelledAt: endedAt, endedAt, status: "CANCELLED", updatedAt: endedAt } },
      { session: sessionOf(transaction) },
    );
  }

  async createSubscription(subscription: Subscription, transaction: TransactionContext) {
    await this.db.collection<Subscription>(COLLECTIONS.subscriptions).insertOne(subscription, { session: sessionOf(transaction) });
  }

  async createAuditEvent(event: AuditEvent, transaction: TransactionContext) {
    await this.db.collection<AuditEvent>(COLLECTIONS.auditEvents).insertOne(event, { session: sessionOf(transaction) });
  }
}
