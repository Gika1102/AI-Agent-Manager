import { executionRepository } from "../repositories/execution.repository";
import { agentExecutor } from "../executors/mock-agent-executor";
import { policyEngine } from "../policies/policy-engine";
import { agentService } from "./agent.service";
import { policyService } from "./policy.service";
import { auditService } from "./audit.service";
import { AppError } from "../utils/http-error";
import { ERROR_MESSAGES, REASONS } from "../constants";
import {
  AgentStatus,
  AuditAction,
  ExecutionStatus,
  DECISION_TO_STATUS,
  DECISION_TO_AUDIT_ACTION,
} from "../enums";
import { newCorrelationId } from "../utils/telemetry";
import type {
  Actor,
  CreateExecutionInput,
  ExecutionEntity,
  IAgentExecutionProvider,
  IExecutionRepository,
} from "../types";
import type { AgentService } from "./agent.service";
import type { PolicyService } from "./policy.service";
import type { AuditService } from "./audit.service";
import type { PolicyEngine } from "../policies/policy-engine";

/**
 * ExecutionService orchestrates the full governance flow:
 * validate -> find agent -> honor status -> simulate -> evaluate policies ->
 * build decision -> persist -> audit -> respond.
 *
 * Policy evaluation lives exclusively in the Policy Engine; this service never
 * inspects inputs for policy logic itself.
 */
export class ExecutionService {
  constructor(
    private readonly repo: IExecutionRepository = executionRepository,
    private readonly executor: IAgentExecutionProvider = agentExecutor,
    private readonly engine: PolicyEngine = policyEngine,
    private readonly agents: AgentService = agentService,
    private readonly policies: PolicyService = policyService,
    private readonly audit: AuditService = auditService,
  ) {}

  async list(limit?: number): Promise<ExecutionEntity[]> {
    return this.repo.findAll(limit);
  }

  async getById(id: number): Promise<ExecutionEntity> {
    const execution = await this.repo.findById(id);
    if (!execution) {
      throw AppError.notFound(
        ERROR_MESSAGES.EXECUTION_NOT_FOUND,
        "Execution Not Found",
      );
    }
    return execution;
  }

  async listByAgent(agentId: number): Promise<ExecutionEntity[]> {
    await this.agents.getById(agentId); // 404s if the agent doesn't exist
    return this.repo.findByAgentId(agentId);
  }

  async create(
    input: CreateExecutionInput,
    actor: Actor,
  ): Promise<ExecutionEntity> {
    const correlationId = newCorrelationId();

    // 1. Find the agent (404 if missing).
    const agent = await this.agents.getById(input.agentId);

    // 2. Honor runtime status: suspended / kill-switched agents refuse to run.
    if (agent.status !== AgentStatus.ACTIVE) {
      throw AppError.forbidden(
        `${REASONS.AGENT_NOT_ACTIVE} Current status: ${agent.status}.`,
        "Agent Not Active",
      );
    }

    // 3. Simulate execution (no external AI call).
    const result = await this.executor.execute(agent, input);

    // 4. Evaluate policies via the Policy Engine.
    const enabledPolicies = await this.policies.listEnabled();
    const decision = this.engine.evaluate(
      {
        agent,
        input: result.input,
        action: result.action,
        tool: result.tool,
        estimatedCost: result.estimatedCost,
      },
      enabledPolicies,
    );

    // 5. Persist the execution with its decision + telemetry.
    const execution = await this.repo.create({
      agentId: agent.id,
      input: result.input,
      action: result.action,
      tool: result.tool,
      estimatedCost: result.estimatedCost,
      duration: result.duration,
      latency: result.latency,
      decision: decision.decision,
      reason: decision.reason,
      triggeredPolicy: decision.triggeredPolicy,
      status: DECISION_TO_STATUS[decision.decision],
      traceId: result.traceId,
      spanId: result.spanId,
    });

    // 6. Write the audit event.
    await this.audit.record({
      actor,
      target: `execution:${execution.id} agent:${agent.name}`,
      action: DECISION_TO_AUDIT_ACTION[decision.decision],
      reason: decision.reason,
      correlationId,
    });

    return execution;
  }

  /** Approve a held execution: PENDING_APPROVAL -> COMPLETED, audited. */
  async approve(
    id: number,
    actor: Actor,
    reason?: string,
  ): Promise<ExecutionEntity> {
    return this.resolveApproval(
      id,
      actor,
      ExecutionStatus.COMPLETED,
      AuditAction.EXECUTION_APPROVED,
      reason?.trim() || REASONS.EXECUTION_APPROVED,
    );
  }

  /** Reject a held execution: PENDING_APPROVAL -> BLOCKED, audited. */
  async reject(
    id: number,
    actor: Actor,
    reason?: string,
  ): Promise<ExecutionEntity> {
    return this.resolveApproval(
      id,
      actor,
      ExecutionStatus.BLOCKED,
      AuditAction.EXECUTION_REJECTED,
      reason?.trim() || REASONS.EXECUTION_REJECTED,
    );
  }

  private async resolveApproval(
    id: number,
    actor: Actor,
    status: ExecutionStatus,
    action: AuditAction,
    reason: string,
  ): Promise<ExecutionEntity> {
    const correlationId = newCorrelationId();

    // 1. Load the execution (404 if missing).
    const execution = await this.getById(id);

    // 2. Only executions actually held for review may be resolved.
    if (execution.status !== ExecutionStatus.PENDING_APPROVAL) {
      throw AppError.conflict(
        ERROR_MESSAGES.EXECUTION_NOT_PENDING,
        "Execution Not Pending Approval",
      );
    }

    // 3. Transition status + record the reviewer's reason on the execution.
    const updated = await this.repo.update(id, { status, reason });

    // 4. Write the audit event with actor, reason and correlation id.
    await this.audit.record({
      actor,
      target: `execution:${execution.id} agent:${execution.agentId}`,
      action,
      reason,
      correlationId,
    });

    return updated;
  }
}

export const executionService = new ExecutionService();
