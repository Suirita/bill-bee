import "server-only";

import type { z } from "zod";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ApplicationError } from "@/server/errors/application-error";

export function parseInput<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new ApplicationError(ERROR_CODES.VALIDATION_INVALID_INPUT, 400);
  }

  return result.data;
}
