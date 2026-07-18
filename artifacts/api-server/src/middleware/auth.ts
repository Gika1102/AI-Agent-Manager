import type { Request, Response, NextFunction, RequestHandler } from "express";
import { verifyAccessToken } from "../utils/tokens";
import { AppError } from "../utils/http-error";
import { ERROR_MESSAGES } from "../constants";
import { auditService } from "../services/audit.service";
import { AuditAction, type Role } from "../enums";
import { requestMeta } from "../utils/request-meta";
import type { Actor } from "../types";

/**
 * Verifies the bearer access token and populates req.actor with the same
 * identity shape the RBAC permission checks already consume. Fails closed:
 * a missing or invalid token is rejected with 401 and audited. Governance
 * routes keep using the legacy header resolver; only the JWT routes use this.
 */
export function authenticate(): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      await audit(req, ERROR_MESSAGES.MISSING_TOKEN);
      return next(AppError.unauthorized(ERROR_MESSAGES.MISSING_TOKEN));
    }

    try {
      const payload = verifyAccessToken(token);
      const actor: Actor = {
        id: payload.userId,
        name: payload.name,
        email: payload.email,
        role: payload.role as Role,
        department: payload.department,
      };
      req.actor = actor;
      next();
    } catch {
      await audit(req, ERROR_MESSAGES.INVALID_TOKEN);
      next(AppError.unauthorized(ERROR_MESSAGES.INVALID_TOKEN));
    }
  };
}

/** Best-effort audit of an authentication failure (never blocks the response). */
async function audit(req: Request, reason: string): Promise<void> {
  const meta = requestMeta(req);
  try {
    await auditService.record({
      actorLabel: "anonymous",
      target: `${req.method} ${req.originalUrl}`,
      action: AuditAction.ACCESS_DENIED,
      reason,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
  } catch {
    // Auditing must never leak access or crash the request.
  }
}
