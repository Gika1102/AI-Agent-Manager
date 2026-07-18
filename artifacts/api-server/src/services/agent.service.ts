import { agentRepository } from "../repositories/agent.repository";
import { AppError } from "../utils/http-error";
import { ERROR_MESSAGES } from "../constants";
import type { AgentEntity, IAgentRepository } from "../types";

/** Read-only agent inventory access for the governance surface. */
export class AgentService {
  constructor(private readonly repo: IAgentRepository = agentRepository) {}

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
}

export const agentService = new AgentService();
