import { agentRepository } from "../repositories/agent.repository";
import { executionRepository } from "../repositories/execution.repository";
import { Decision, ExecutionStatus, RiskLevel } from "../enums";
import type {
  ExecutionEntity,
  IAgentRepository,
  IExecutionRepository,
} from "../types";

export interface DashboardSummary {
  totalAgents: number;
  totalExecutions: number;
  allowedExecutions: number;
  blockedExecutions: number;
  approvalRequiredExecutions: number;
  totalEstimatedCost: number;
  executionsByStatus: { status: string; count: number }[];
  riskDistribution: { riskLevel: string; count: number }[];
  recentActivity: ExecutionEntity[];
  costPerAgent: {
    agentId: number;
    agentName: string;
    totalCost: number;
    executions: number;
  }[];
  costPerDepartment: {
    department: string;
    totalCost: number;
    executions: number;
  }[];
}

/** Aggregates the executive / FinOps governance dashboard. */
export class DashboardService {
  constructor(
    private readonly agents: IAgentRepository = agentRepository,
    private readonly executions: IExecutionRepository = executionRepository,
  ) {}

  async getSummary(): Promise<DashboardSummary> {
    const [
      agents,
      totalExecutions,
      byDecision,
      byStatus,
      totalEstimatedCost,
      recentActivity,
      allExecutions,
    ] = await Promise.all([
      this.agents.findAll(),
      this.executions.countAll(),
      this.executions.groupByDecision(),
      this.executions.groupByStatus(),
      this.executions.totalEstimatedCost(),
      this.executions.findAll(10),
      this.executions.findAll(100_000),
    ]);

    const agentById = new Map(agents.map((a) => [a.id, a]));

    // Cost per agent.
    const perAgent = new Map<number, { totalCost: number; executions: number }>();
    // Cost per department (businessArea).
    const perDept = new Map<string, { totalCost: number; executions: number }>();

    for (const exec of allExecutions) {
      const agentAgg = perAgent.get(exec.agentId) ?? {
        totalCost: 0,
        executions: 0,
      };
      agentAgg.totalCost += exec.estimatedCost;
      agentAgg.executions += 1;
      perAgent.set(exec.agentId, agentAgg);

      const dept = agentById.get(exec.agentId)?.businessArea ?? "Unknown";
      const deptAgg = perDept.get(dept) ?? { totalCost: 0, executions: 0 };
      deptAgg.totalCost += exec.estimatedCost;
      deptAgg.executions += 1;
      perDept.set(dept, deptAgg);
    }

    const riskCounts: Record<string, number> = {
      [RiskLevel.LOW]: 0,
      [RiskLevel.MEDIUM]: 0,
      [RiskLevel.HIGH]: 0,
    };
    for (const agent of agents) {
      if (agent.riskLevel in riskCounts) riskCounts[agent.riskLevel] += 1;
    }

    return {
      totalAgents: agents.length,
      totalExecutions,
      allowedExecutions: byDecision[Decision.ALLOWED],
      blockedExecutions: byDecision[Decision.BLOCKED],
      approvalRequiredExecutions: byDecision[Decision.APPROVAL_REQUIRED],
      totalEstimatedCost: Math.round(totalEstimatedCost * 100) / 100,
      executionsByStatus: [
        ExecutionStatus.COMPLETED,
        ExecutionStatus.BLOCKED,
        ExecutionStatus.PENDING_APPROVAL,
      ].map((status) => ({ status, count: byStatus[status] })),
      riskDistribution: Object.entries(riskCounts).map(([riskLevel, count]) => ({
        riskLevel,
        count,
      })),
      recentActivity,
      costPerAgent: [...perAgent.entries()].map(([agentId, agg]) => ({
        agentId,
        agentName: agentById.get(agentId)?.name ?? `Agent ${agentId}`,
        totalCost: Math.round(agg.totalCost * 100) / 100,
        executions: agg.executions,
      })),
      costPerDepartment: [...perDept.entries()].map(([department, agg]) => ({
        department,
        totalCost: Math.round(agg.totalCost * 100) / 100,
        executions: agg.executions,
      })),
    };
  }
}

export const dashboardService = new DashboardService();
