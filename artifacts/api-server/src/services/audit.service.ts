import { auditRepository } from "../repositories/audit.repository";
import { logger } from "../lib/logger";
import { newCorrelationId } from "../utils/telemetry";
import { ANONYMOUS_ACTOR } from "../constants";
import type { AuditAction } from "../enums";
import type { Actor, AuditEventEntity, IAuditRepository } from "../types";

interface RecordAuditInput {
  /** Resolved actor. Omit and pass `actorLabel` for anonymous events (e.g. failed logins). */
  actor?: Actor;
  /** Explicit actor label used when no resolved actor is available. */
  actorLabel?: string;
  target: string;
  action: AuditAction;
  reason: string;
  correlationId?: string;
  /** Optional request metadata captured for auth-related events. */
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Writes auditable events for every important action. Also emits a structured
 * log line so the audit trail is observable in real time.
 */
export class AuditService {
  constructor(private readonly repo: IAuditRepository = auditRepository) {}

  async record(input: RecordAuditInput): Promise<AuditEventEntity> {
    const correlationId = input.correlationId ?? newCorrelationId();
    const actorLabel = input.actor
      ? `${input.actor.name} (${input.actor.role})`
      : (input.actorLabel ?? ANONYMOUS_ACTOR);
    const event = await this.repo.create({
      actor: actorLabel,
      target: input.target,
      action: input.action,
      reason: input.reason,
      correlationId,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    });
    logger.info(
      {
        audit: {
          actor: event.actor,
          action: event.action,
          target: event.target,
          correlationId: event.correlationId,
        },
      },
      "audit event recorded",
    );
    return event;
  }

  async list(limit?: number): Promise<AuditEventEntity[]> {
    return this.repo.findAll(limit);
  }
}

export const auditService = new AuditService();
