import { Decision, PolicyType } from "../enums";
import { REASONS } from "../constants";
import type { IPolicy, PolicyContext, PolicyResult } from "../types";

/**
 * Policy 3 — blocks executions requesting a tool outside the agent's
 * authorized tool list.
 */
export class AuthorizedToolPolicy implements IPolicy {
  readonly name = "Authorized Tools";
  readonly type = PolicyType.AUTHORIZED_TOOLS;

  evaluate(context: PolicyContext): PolicyResult | null {
    const requested = context.tool.trim();
    if (!requested) return null;
    const authorized = context.agent.authorizedTools.map((t) =>
      t.toLowerCase(),
    );
    if (authorized.includes(requested.toLowerCase())) return null;
    return {
      decision: Decision.BLOCKED,
      reason: `${REASONS.UNAUTHORIZED_TOOL} Agent "${context.agent.name}" is not allowed to use "${requested}".`,
    };
  }
}
