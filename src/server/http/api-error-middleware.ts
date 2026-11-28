import "server-only";

import { unstable_rethrow } from "next/navigation";

import { errorResponse, getApiErrorDetails } from "@/server/http/api-response";
import { getApiRequestId, logApiError } from "@/server/logging/application-logger";

type ApiRouteHandler<Arguments extends unknown[]> = (...args: Arguments) => Response | Promise<Response>;

export function withApiErrorHandling<Arguments extends unknown[]>(handler: ApiRouteHandler<Arguments>) {
  return async (...args: Arguments): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      unstable_rethrow(error);
      const request = args[0] instanceof Request ? args[0] : null;
      const requestId = getApiRequestId(request);
      const details = getApiErrorDetails(error);

      try {
        await logApiError({ details, error, request, requestId });
      } catch (loggingError) {
        console.error("Failed to persist API error log", loggingError);
      }

      const response = errorResponse(error);
      response.headers.set("x-request-id", requestId);
      return response;
    }
  };
}
