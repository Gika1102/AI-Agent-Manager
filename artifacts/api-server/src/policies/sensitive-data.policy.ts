import { Decision, PolicyType } from "../enums";
import { SENSITIVE_DATA_KEYWORDS, REASONS } from "../constants";
import type { IPolicy, PolicyContext, PolicyResult } from "../types";

/** Policy 1 — blocks executions whose input contains sensitive-data keywords. */
export class SensitiveDataPolicy implements IPolicy {
  readonly name = "Sensitive Data Protection";
  readonly type = PolicyType.SENSITIVE_DATA;

  evaluate(context: PolicyContext): PolicyResult | null {
    const haystack = `${context.input} ${context.action}`.toLowerCase();
    const matched = SENSITIVE_DATA_KEYWORDS.find((kw) => haystack.includes(kw));
    if (!matched) return null;
    return {
      decision: Decision.BLOCKED,
      reason: `${REASONS.SENSITIVE_DATA} Keyword: "${matched}".`,
    };
  }
}
