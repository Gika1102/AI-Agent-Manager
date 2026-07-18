import { prisma } from "../lib/prisma";
import type { IPolicyRepository, PolicyEntity } from "../types";

class PolicyRepository implements IPolicyRepository {
  async findAll(): Promise<PolicyEntity[]> {
    return prisma.policy.findMany({ orderBy: { id: "asc" } });
  }

  async findEnabled(): Promise<PolicyEntity[]> {
    return prisma.policy.findMany({
      where: { enabled: true },
      orderBy: { id: "asc" },
    });
  }
}

export const policyRepository: IPolicyRepository = new PolicyRepository();
