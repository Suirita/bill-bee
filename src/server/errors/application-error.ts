import "server-only";

import type { ErrorCode } from "@/lib/errors/error-codes";

export class ApplicationError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, status: number) {
    super(code);
    this.name = "ApplicationError";
    this.code = code;
    this.status = status;
  }
}
