import type { Request } from "express";

/** Extracts the client IP address and user agent for audit records. */
export function requestMeta(req: Request): {
  ipAddress: string;
  userAgent: string;
} {
  const forwarded = req.headers["x-forwarded-for"];
  const forwardedIp = Array.isArray(forwarded)
    ? forwarded[0]
    : forwarded?.split(",")[0]?.trim();
  return {
    ipAddress: forwardedIp || req.ip || req.socket.remoteAddress || "unknown",
    userAgent: req.headers["user-agent"] ?? "unknown",
  };
}
