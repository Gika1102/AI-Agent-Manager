import type { Request, Response } from "express";
import { auditService } from "../services/audit.service";

export const auditController = {
  async list(req: Request, res: Response): Promise<void> {
    const limit = req.query["limit"] ? Number(req.query["limit"]) : undefined;
    res.json(await auditService.list(limit));
  },
};
