import "server-only";

import type { VerificationPurpose } from "@/server/domain/verification";

type PendingEmail = {
  id: string;
  payload: { challengeId: string; code: string; purpose: VerificationPurpose };
  recipient: string;
};

type EmailOutboxStore = {
  findPending(limit: number): Promise<PendingEmail[]>;
  markFailed(id: string, errorCode: string): Promise<void>;
  markProcessed(id: string, processedAt: Date): Promise<void>;
};

type EmailSender = {
  send(item: PendingEmail): Promise<void>;
};

type Clock = { now(): Date };

export function createEmailOutboxDispatcher(store: EmailOutboxStore, sender: EmailSender, clock: Clock) {
  return {
    async dispatch(limit: number) {
      const pending = await store.findPending(limit);
      let processed = 0;
      let failed = 0;

      for (const item of pending) {
        try {
          await sender.send(item);
          await store.markProcessed(item.id, clock.now());
          processed += 1;
        } catch {
          await store.markFailed(item.id, "EMAIL_DELIVERY_FAILED");
          failed += 1;
        }
      }

      return { failed, processed };
    },
  };
}
