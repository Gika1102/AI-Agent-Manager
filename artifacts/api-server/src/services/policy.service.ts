import { policyRepository } from "../repositories/policy.repository";
import type { IPolicyRepository, PolicyEntity } from "../types";

/** Read access to governance policies. */
export class PolicyService {
  constructor(private readonly repo: IPolicyRepository = policyRepository) {}

  async list(): Promise<PolicyEntity[]> {
    return this.repo.findAll();
  }

  async listEnabled(): Promise<PolicyEntity[]> {
    return this.repo.findEnabled();
  }
}

export const policyService = new PolicyService();
