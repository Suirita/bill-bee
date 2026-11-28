import "server-only";

import { isIP } from "node:net";
import type { NextRequest } from "next/server";

function getTrustedProxyHops() {
  const configuredValue = process.env.TRUSTED_PROXY_HOPS?.trim();
  if (!configuredValue) return 0;

  const trustedProxyHops = Number(configuredValue);
  if (!Number.isSafeInteger(trustedProxyHops) || trustedProxyHops < 0 || trustedProxyHops > 10) {
    throw new Error("TRUSTED_PROXY_HOPS must be an integer between 0 and 10");
  }

  return trustedProxyHops;
}

function getClientIpAddress(request: NextRequest, trustedProxyHops: number) {
  if (trustedProxyHops === 0) return null;

  const forwardedChain = request.headers.get("x-forwarded-for")
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean) ?? [];
  const candidate = forwardedChain.at(-trustedProxyHops);

  return candidate && isIP(candidate) ? candidate : null;
}

export function getRequestMetadata(request: NextRequest, trustedProxyHops = getTrustedProxyHops()) {

  return {
    ipAddress: getClientIpAddress(request, trustedProxyHops),
    userAgent: request.headers.get("user-agent"),
  };
}

export function getRateLimitKey(request: NextRequest, operation: string, trustedProxyHops?: number) {
  return `${operation}:${getRequestMetadata(request, trustedProxyHops).ipAddress ?? "unknown"}`;
}
