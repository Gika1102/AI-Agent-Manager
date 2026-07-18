import { auditRepository } from "../repositories/audit.repository";
import { logger } from "../lib/logger";
import { newCorrelationId } from "../utils/telemetry";
import type { AuditAction } from "../enums";
import type { Actor, AuditEventEntity, IAuditRepository } from "../types";

interface RecordAuditInput {
  actor: Actor;
  target: string;
  action: AuditAction;
  reason: string;
  correlationId?: string;
}

/**
 * Writes auditable events for every important action. Also emits a structured
 * log line so the audit trail is observable in real time.
 */
export class AuditService {
  constructor(private readonly repo: IAuditRepository = auditRepository) {}

  async record(input: RecordAuditInput): Promise<AuditEventEntity> {
    const correlationId = input.correlationId ?? newCorrelationId();
    const event = await this.repo.create({
      actor: `${input.actor.name} (${input.actor.role})`,
      target: input.target,
      action: input.action,
      reason: input.reason,
      correlationId,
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
