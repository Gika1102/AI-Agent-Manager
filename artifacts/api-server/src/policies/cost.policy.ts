import { Decision, PolicyType } from "../enums";
import { REASONS } from "../constants";
import { config } from "../config";
import type { IPolicy, PolicyContext, PolicyResult } from "../types";

/**
 * Policy 2 — requires human approval when the estimated cost exceeds the
 * configurable company limit (config.executionCostLimit).
 */
export class CostPolicy implements IPolicy {
  readonly name = "Execution Cost Threshold";
  readonly type = PolicyType.COST;

  evaluate(context: PolicyContext): PolicyResult | null {
    if (context.estimatedCost <= config.executionCostLimit) return null;
    return {
      decision: Decision.APPROVAL_REQUIRED,
      reason: `${REASONS.COST_EXCEEDED} Estimated $${context.estimatedCost.toFixed(
        2,
      )} exceeds limit $${config.executionCostLimit.toFixed(2)}.`,
    };
  }
}
