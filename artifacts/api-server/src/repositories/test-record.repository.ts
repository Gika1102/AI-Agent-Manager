import { prisma } from "../lib/prisma";
import type { ITestRecordRepository, TestRecordEntity } from "../types";

class TestRecordRepository implements ITestRecordRepository {
  async findAll(): Promise<TestRecordEntity[]> {
    return prisma.testRecord.findMany({ orderBy: { id: "asc" } });
  }
}

export const testRecordRepository: ITestRecordRepository =
  new TestRecordRepository();
