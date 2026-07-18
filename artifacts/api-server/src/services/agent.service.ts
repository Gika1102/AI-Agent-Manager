import { agentRepository } from "../repositories/agent.repository";
import { auditService } from "./audit.service";
import { AppError } from "../utils/http-error";
import { ERROR_MESSAGES } from "../constants";
import { AgentStatus, AuditAction } from "../enums";
import { newCorrelationId } from "../utils/telemetry";
import type { Actor, AgentEntity, IAgentRepository } from "../types";
import type { AuditService } from "./audit.service";

/** Agent inventory access plus governed runtime-status controls. */
export class AgentService {
  constructor(
    private readonly repo: IAgentRepository = agentRepository,
    private readonly audit: AuditService = auditService,
  ) {}

  async list(): Promise<AgentEntity[]> {
    return this.repo.findAll();
  }

  async getById(id: number): Promise<AgentEntity> {
    const agent = await this.repo.findById(id);
    if (!agent) {
      throw AppError.notFound(ERROR_MESSAGES.AGENT_NOT_FOUND, "Agent Not Found");
    }
    return agent;
  }

  /**
   * Governed kill-switch / suspension control. Changes an agent's runtime
   * status and writes an audit event. Suspended or killed agents fail closed at
   * execution time (enforced by the ExecutionService).
   */
  async updateStatus(
    id: number,
    status: AgentStatus,
    actor: Actor,
    reason?: string,
  ): Promise<AgentEntity> {
    const agent = await this.getById(id); // 404s if the agent doesn't exist

    if (agent.status === status) {
      return agent; // No-op: status already applied, nothing to audit.
    }

    const updated = await this.repo.updateStatus(id, status);

    await this.audit.record({
      actor,
      target: `agent:${updated.id} ${updated.name}`,
      action: AuditAction.AGENT_STATUS_CHANGED,
      reason:
        `Status changed ${agent.status} -> ${status}.` +
        (reason?.trim() ? ` ${reason.trim()}` : ""),
      correlationId: newCorrelationId(),
    });

    return updated;
  }
}

export const agentService = new AgentService();
