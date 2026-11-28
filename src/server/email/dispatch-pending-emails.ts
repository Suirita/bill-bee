import "server-only";

import { getDatabaseConnection } from "@/server/database/database";
import { BrevoEmailSender } from "@/server/email/brevo-email-sender";
import { createEmailOutboxDispatcher } from "@/server/email/email-outbox-dispatcher";
import { MongoEmailOutboxStore } from "@/server/email/mongo-email-outbox-store";

export async function dispatchPendingEmails(limit = 10) {
  const { db } = await getDatabaseConnection();
  const dispatcher = createEmailOutboxDispatcher(
    new MongoEmailOutboxStore(db),
    new BrevoEmailSender(),
    { now: () => new Date() },
  );
  return dispatcher.dispatch(limit);
}
