export type TransactionContext = object;

export type TransactionRunner = {
  run<T>(work: (transaction: TransactionContext) => Promise<T>): Promise<T>;
};
