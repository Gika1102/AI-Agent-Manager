import { testRecordRepository } from "../repositories/test-record.repository";
import type { ITestRecordRepository, TestRecordEntity } from "../types";

/** Read access to the test entity records. */
export class TestRecordService {
  constructor(
    private readonly repo: ITestRecordRepository = testRecordRepository,
  ) {}

  async list(): Promise<TestRecordEntity[]> {
    return this.repo.findAll();
  }
}

export const testRecordService = new TestRecordService();
