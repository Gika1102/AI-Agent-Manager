import type { Request, Response } from "express";
import { agentService } from "../services/agent.service";
import { executionService } from "../services/execution.service";
import { AppError } from "../utils/http-error";
import type { AgentStatus } from "../enums";

/** Thin controllers — no business logic, delegate to services. */
export const agentController = {
  async list(_req: Request, res: Response): Promise<void> {
    const agents = await agentService.list();
    res.json(agents);
  },

  async getById(req: Request, res: Response): Promise<void> {
    const agent = await agentService.getById(Number(req.params["id"]));
    res.json(agent);
  },

  async updateStatus(req: Request, res: Response): Promise<void> {
    const actor = req.actor;
    if (!actor) throw AppError.unauthorized("Missing actor.");
    const body = req.body as { status: AgentStatus; reason?: string };
    const agent = await agentService.updateStatus(
      Number(req.params["id"]),
      body.status,
      actor,
      body.reason,
    );
    res.json(agent);
  },

  async listExecutions(req: Request, res: Response): Promise<void> {
    const executions = await executionService.listByAgent(
      Number(req.params["id"]),
    );
    res.json(executions);
  },
};
