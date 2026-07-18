import type { Request, Response } from "express";
import { policyService } from "../services/policy.service";

export const policyController = {
  async list(_req: Request, res: Response): Promise<void> {
    res.json(await policyService.list());
  },
};
