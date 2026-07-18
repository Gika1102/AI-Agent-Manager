import type { Request, Response } from "express";
import { dashboardService } from "../services/dashboard.service";

export const dashboardController = {
  async getSummary(_req: Request, res: Response): Promise<void> {
    res.json(await dashboardService.getSummary());
  },
};
