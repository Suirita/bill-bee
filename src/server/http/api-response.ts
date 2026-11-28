import "server-only";

import { MongoServerError } from "mongodb";
import { NextResponse } from "next/server";

import { ERROR_CODES, type ErrorCode } from "@/lib/errors/error-codes";
import { ApplicationError } from "@/server/errors/application-error";

const HTTP_STATUS_TITLES: Readonly<Record<number, string>> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  415: "Unsupported Media Type",
  422: "Unprocessable Content",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

export type ApiErrorDetails = {
  code: ErrorCode;
  status: number;
};

export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

function problemResponse(code: ErrorCode, status: number) {
  return NextResponse.json(
    {
      code,
      status,
      title: HTTP_STATUS_TITLES[status] ?? "Request Failed",
      type: "about:blank",
    },
    {
      headers: { "content-type": "application/problem+json" },
      status,
    },
  );
}

export function getApiErrorDetails(error: unknown): ApiErrorDetails {
  if (error instanceof ApplicationError) {
    return { code: error.code, status: error.status };
  }

  if (error instanceof MongoServerError && error.code === 11000) {
    const key = Object.keys(error.keyPattern ?? {})[0];
    if (key === "emailNormalized") {
      return { code: ERROR_CODES.AUTH_EMAIL_ALREADY_REGISTERED, status: 409 };
    }
    if (key === "businessEmailNormalized") {
      return { code: ERROR_CODES.COMPANY_EMAIL_ALREADY_EXISTS, status: 409 };
    }
    if (key === "countryCode" || key === "legalIdNormalized") {
      return { code: ERROR_CODES.COMPANY_LEGAL_ID_ALREADY_EXISTS, status: 409 };
    }
    if (key === "userId") {
      return { code: ERROR_CODES.COMPANY_ALREADY_EXISTS, status: 409 };
    }
  }

  return { code: ERROR_CODES.INTERNAL_ERROR, status: 500 };
}

export function errorResponse(error: unknown) {
  const details = getApiErrorDetails(error);
  return problemResponse(details.code, details.status);
}

export async function readJson(request: Request) {
  try {
    return await request.json() as unknown;
  } catch {
    throw new ApplicationError(ERROR_CODES.VALIDATION_INVALID_INPUT, 400);
  }
}
