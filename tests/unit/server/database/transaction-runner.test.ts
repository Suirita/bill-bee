import { describe, expect, it, vi } from "vitest";
import type { MongoClient } from "mongodb";

import { MongoTransactionRunner } from "@/server/database/transaction-runner";

describe("MongoTransactionRunner", () => {
  it("returns the transaction result and always closes the session", async () => {
    const endSession = vi.fn(async () => undefined);
    const session = {
      endSession,
      withTransaction: vi.fn(async (work: () => Promise<string>) => work()),
    };
    const client = { startSession: vi.fn(() => session) };
    const runner = new MongoTransactionRunner(client as unknown as MongoClient);

    await expect(runner.run(async () => "committed")).resolves.toBe("committed");
    expect(session.withTransaction).toHaveBeenCalledOnce();
    expect(endSession).toHaveBeenCalledOnce();
  });

  it("propagates failures so MongoDB aborts the transaction", async () => {
    const endSession = vi.fn(async () => undefined);
    const session = {
      endSession,
      withTransaction: vi.fn(async (work: () => Promise<never>) => work()),
    };
    const client = { startSession: vi.fn(() => session) };
    const runner = new MongoTransactionRunner(client as unknown as MongoClient);

    await expect(runner.run(async () => {
      throw new Error("write failed");
    })).rejects.toThrow("write failed");
    expect(endSession).toHaveBeenCalledOnce();
  });

  it("rejects an undefined transaction result before MongoDB can commit it", async () => {
    const endSession = vi.fn(async () => undefined);
    const session = {
      endSession,
      withTransaction: vi.fn(async (work: () => Promise<unknown>) => work()),
    };
    const client = { startSession: vi.fn(() => session) };
    const runner = new MongoTransactionRunner(client as unknown as MongoClient);

    await expect(runner.run(async () => undefined)).rejects.toThrow("without a result");
    expect(endSession).toHaveBeenCalledOnce();
  });
});
