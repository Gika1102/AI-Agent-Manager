import type { Request, Response } from "express";
import { executionService } from "../services/execution.service";
import { AppError } from "../utils/http-error";
import type { CreateExecutionInput } from "../types";

export const executionController = {
  async list(req: Request, res: Response): Promise<void> {
    const limit = req.query["limit"] ? Number(req.query["limit"]) : undefined;
    res.json(await executionService.list(limit));
  },

  async getById(req: Request, res: Response): Promise<void> {
    res.json(await executionService.getById(Number(req.params["id"])));
  },

  async create(req: Request, res: Response): Promise<void> {
    const actor = req.actor;
    if (!actor) throw AppError.unauthorized("Missing actor.");
    const body = req.body as CreateExecutionInput;
    const execution = await executionService.create(body, actor);
    res.status(201).json(execution);
  },

  async approve(req: Request, res: Response): Promise<void> {
    const actor = req.actor;
    if (!actor) throw AppError.unauthorized("Missing actor.");
    const reason = (req.body as { reason?: string })?.reason;
    const execution = await executionService.approve(
      Number(req.params["id"]),
      actor,
      reason,
    );
    res.json(execution);
  },

  async reject(req: Request, res: Response): Promise<void> {
    const actor = req.actor;
    if (!actor) throw AppError.unauthorized("Missing actor.");
    const reason = (req.body as { reason?: string })?.reason;
    const execution = await executionService.reject(
      Number(req.params["id"]),
      actor,
      reason,
    );
    res.json(execution);
  },
};
