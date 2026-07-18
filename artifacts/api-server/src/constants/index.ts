import { Decision, PolicyType, PolicySeverity } from "../enums";

/** Keywords that trigger the Sensitive Data Protection policy. */
export const SENSITIVE_DATA_KEYWORDS: readonly string[] = [
  "cpf",
  "credit card",
  "salary",
  "bank account",
  "financial report",
  "customer export",
];

/** Human-readable reasons attached to decisions. */
export const REASONS = {
  SENSITIVE_DATA: "Sensitive data detected.",
  COST_EXCEEDED: "Estimated execution cost exceeds company policy.",
  UNAUTHORIZED_TOOL: "Unauthorized tool requested.",
  ALLOWED: "Execution complies with all governance policies.",
  AGENT_NOT_ACTIVE:
    "Agent is not active (suspended or kill-switched) and cannot execute.",
  POLICY_EVALUATION_FAILED:
    "Policy evaluation failed; execution blocked by fail-closed default.",
  EXECUTION_APPROVED: "Execution approved by reviewer.",
  EXECUTION_REJECTED: "Execution rejected by reviewer.",
} as const;

/** Canonical policy definitions used for seeding and reference. */
export const POLICY_DEFINITIONS = [
  {
    name: "Sensitive Data Protection",
    description:
      "Blocks executions whose input contains sensitive-data keywords (cpf, credit card, salary, bank account, financial report, customer export).",
    type: PolicyType.SENSITIVE_DATA,
    severity: PolicySeverity.CRITICAL,
    decision: Decision.BLOCKED,
  },
  {
    name: "Execution Cost Threshold",
    description:
      "Requires human approval when the estimated execution cost exceeds the configurable company limit.",
    type: PolicyType.COST,
    severity: PolicySeverity.MEDIUM,
    decision: Decision.APPROVAL_REQUIRED,
  },
  {
    name: "Authorized Tools",
    description:
      "Blocks executions that request a tool outside the agent's authorized tool list.",
    type: PolicyType.AUTHORIZED_TOOLS,
    severity: PolicySeverity.HIGH,
    decision: Decision.BLOCKED,
  },
] as const;

export const ERROR_MESSAGES = {
  AGENT_NOT_FOUND: "Agent not found.",
  EXECUTION_NOT_FOUND: "Execution not found.",
  EXECUTION_NOT_PENDING:
    "Execution is not awaiting approval and cannot be approved or rejected.",
  VALIDATION_FAILED: "Request validation failed.",
  UNAUTHENTICATED: "Unable to resolve acting user from request.",
  FORBIDDEN: "You do not have permission to perform this action.",
  INTERNAL: "An unexpected error occurred.",
  NOT_FOUND: "Resource not found.",
  RATE_LIMITED: "Too many requests. Please slow down.",
  // --- Authentication ---
  INVALID_CREDENTIALS: "Invalid credentials",
  INSUFFICIENT_PERMISSIONS: "Insufficient permissions",
  MISSING_TOKEN: "Authentication required.",
  INVALID_TOKEN: "Invalid or expired token.",
  INVALID_REFRESH_TOKEN: "Invalid or expired refresh token.",
  ACCOUNT_DISABLED: "This account is disabled.",
  USER_NOT_FOUND: "User not found.",
  EMAIL_IN_USE: "A user with this email already exists.",
} as const;

/** Anonymous actor label used for unauthenticated audit events (failed logins). */
export const ANONYMOUS_ACTOR = "anonymous";
