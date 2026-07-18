import type { Agent as PrismaAgent } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { AgentStatus } from "../enums";
import type { AgentEntity, IAgentRepository } from "../types";

function parseJsonArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

/** Deserializes JSON-string array columns into the domain entity. */
export function toAgentEntity(row: PrismaAgent): AgentEntity {
  return {
    ...row,
    authorizedTools: parseJsonArray(row.authorizedTools),
    dependencies: parseJsonArray(row.dependencies),
  };
}

class AgentRepository implements IAgentRepository {
  async findAll(): Promise<AgentEntity[]> {
    const rows = await prisma.agent.findMany({ orderBy: { createdAt: "asc" } });
    return rows.map(toAgentEntity);
  }

  async findById(id: number): Promise<AgentEntity | null> {
    const row = await prisma.agent.findUnique({ where: { id } });
    return row ? toAgentEntity(row) : null;
  }

  async updateStatus(id: number, status: AgentStatus): Promise<AgentEntity> {
    const row = await prisma.agent.update({ where: { id }, data: { status } });
    return toAgentEntity(row);
  }
}

export const agentRepository: IAgentRepository = new AgentRepository();
