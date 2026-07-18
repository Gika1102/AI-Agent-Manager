import type { Execution as PrismaExecution } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { Decision, ExecutionStatus } from "../enums";
import type { ExecutionEntity, IExecutionRepository } from "../types";

class ExecutionRepository implements IExecutionRepository {
  async create(
    data: Omit<PrismaExecution, "id" | "timestamp">,
  ): Promise<ExecutionEntity> {
    return prisma.execution.create({ data });
  }

  async update(
    id: number,
    data: Partial<Omit<PrismaExecution, "id" | "timestamp">>,
  ): Promise<ExecutionEntity> {
    return prisma.execution.update({ where: { id }, data });
  }

  async findAll(limit = 100): Promise<ExecutionEntity[]> {
    return prisma.execution.findMany({
      orderBy: { timestamp: "desc" },
      take: limit,
    });
  }

  async findById(id: number): Promise<ExecutionEntity | null> {
    return prisma.execution.findUnique({ where: { id } });
  }

  async findByAgentId(agentId: number): Promise<ExecutionEntity[]> {
    return prisma.execution.findMany({
      where: { agentId },
      orderBy: { timestamp: "desc" },
    });
  }

  async countAll(): Promise<number> {
    return prisma.execution.count();
  }

  async groupByDecision(): Promise<Record<Decision, number>> {
    const rows = await prisma.execution.groupBy({
      by: ["decision"],
      _count: { _all: true },
    });
    const result: Record<Decision, number> = {
      [Decision.ALLOWED]: 0,
      [Decision.BLOCKED]: 0,
      [Decision.APPROVAL_REQUIRED]: 0,
    };
    for (const row of rows) {
      if (row.decision in result) {
        result[row.decision as Decision] = row._count._all;
      }
    }
    return result;
  }

  async groupByStatus(): Promise<Record<ExecutionStatus, number>> {
    const rows = await prisma.execution.groupBy({
      by: ["status"],
      _count: { _all: true },
    });
    const result: Record<ExecutionStatus, number> = {
      [ExecutionStatus.COMPLETED]: 0,
      [ExecutionStatus.BLOCKED]: 0,
      [ExecutionStatus.PENDING_APPROVAL]: 0,
    };
    for (const row of rows) {
      if (row.status in result) {
        result[row.status as ExecutionStatus] = row._count._all;
      }
    }
    return result;
  }

  async totalEstimatedCost(): Promise<number> {
    const agg = await prisma.execution.aggregate({
      _sum: { estimatedCost: true },
    });
    return agg._sum.estimatedCost ?? 0;
  }
}

export const executionRepository: IExecutionRepository = new ExecutionRepository();
