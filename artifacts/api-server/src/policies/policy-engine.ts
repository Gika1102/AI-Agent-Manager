import { Decision } from "../enums";
import { REASONS } from "../constants";
import { logger } from "../lib/logger";
import type {
  EngineDecision,
  IPolicy,
  PolicyContext,
  PolicyEntity,
} from "../types";
import { SensitiveDataPolicy } from "./sensitive-data.policy";
import { CostPolicy } from "./cost.policy";
import { AuthorizedToolPolicy } from "./authorized-tool.policy";

/**
 * The Policy Engine evaluates an execution against all registered policies and
 * returns a single decision. Policies are pluggable: register a new IPolicy and
 * the engine picks it up without any existing policy or the engine core changing
 * its evaluation loop.
 *
 * Behavior:
 * - Only policies enabled in the database are evaluated (matched by type).
 * - The first triggered policy short-circuits (a BLOCK/APPROVAL decision).
 * - Fail-closed: if a policy throws, the execution is BLOCKED.
 */
export class PolicyEngine {
  private readonly policies: IPolicy[];

  constructor(policies?: IPolicy[]) {
    this.policies = policies ?? [
      new SensitiveDataPolicy(),
      new CostPolicy(),
      new AuthorizedToolPolicy(),
    ];
  }

  /** Register an additional policy at runtime (open/closed principle). */
  register(policy: IPolicy): void {
    this.policies.push(policy);
  }

  evaluate(context: PolicyContext, enabledPolicies: PolicyEntity[]): EngineDecision {
    const enabledTypes = new Set(
      enabledPolicies.filter((p) => p.enabled).map((p) => p.type),
    );

    for (const policy of this.policies) {
      // Respect the enabled/disabled state stored for this policy type.
      if (!enabledTypes.has(policy.type)) continue;

      try {
        const result = policy.evaluate(context);
        if (result && result.decision !== Decision.ALLOWED) {
          return {
            decision: result.decision,
            reason: result.reason,
            triggeredPolicy: policy.name,
          };
        }
      } catch (err) {
        logger.error(
          { err, policy: policy.name },
          "Policy evaluation error — failing closed",
        );
        return {
          decision: Decision.BLOCKED,
          reason: REASONS.POLICY_EVALUATION_FAILED,
          triggeredPolicy: policy.name,
        };
      }
    }

    return {
      decision: Decision.ALLOWED,
      reason: REASONS.ALLOWED,
      triggeredPolicy: null,
    };
  }
}

export const policyEngine = new PolicyEngine();
