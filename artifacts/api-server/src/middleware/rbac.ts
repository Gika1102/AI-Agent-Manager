import type { Request, Response, NextFunction, RequestHandler } from "express";
import { userRepository } from "../repositories/user.repository";
import { roleHasPermission } from "../config/permissions";
import { config } from "../config";
import { AppError } from "../utils/http-error";
import { ERROR_MESSAGES } from "../constants";
import { auditService } from "../services/audit.service";
import { AuditAction, Role, type Permission } from "../enums";
import type { Actor } from "../types";

/**
 * Resolves the acting user from a request header mapped to seeded users
 * (simulated identity — no login flow). Falls back to the configured default
 * actor when no header is present so the dashboard can operate. Fails closed if
 * the resolved id maps to no user.
 */
export function resolveActor(): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const headerVal = req.headers[config.actorHeader];
      const userId =
        (Array.isArray(headerVal) ? headerVal[0] : headerVal) ??
        config.defaultActorId;

      const user = await userRepository.findById(userId);
      if (!user) {
        return next(
          AppError.unauthorized(
            `${ERROR_MESSAGES.UNAUTHENTICATED} (id: ${userId})`,
          ),
        );
      }

      const actor: Actor = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role as Role,
      };
      req.actor = actor;
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Enforces a permission from the centralized matrix. Fails closed: any missing
 * actor or ungranted permission is rejected, and denials are audited.
 */
export function requirePermission(permission: Permission): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const actor = req.actor;
    if (!actor) {
      return next(AppError.unauthorized(ERROR_MESSAGES.UNAUTHENTICATED));
    }

    if (!roleHasPermission(actor.role, permission)) {
      try {
        await auditService.record({
          actor,
          target: `${req.method} ${req.originalUrl}`,
          action: AuditAction.ACCESS_DENIED,
          reason: `Missing permission: ${permission}`,
        });
      } catch {
        // Auditing failure must not leak access — still deny.
      }
      return next(AppError.forbidden(ERROR_MESSAGES.FORBIDDEN));
    }

    next();
  };
}
