import type { Request, Response } from "express";
import { testRecordService } from "../services/test-record.service";

export const testRecordController = {
  async list(_req: Request, res: Response): Promise<void> {
    res.json(await testRecordService.list());
  },
};
