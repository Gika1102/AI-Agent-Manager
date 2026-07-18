/**
 * Centralized domain enums. SQLite has no native enums, so these are the single
 * source of truth for the string values persisted by Prisma and validated by Zod.
 */

export enum Decision {
  ALLOWED = "ALLOWED",
  BLOCKED = "BLOCKED",
  APPROVAL_REQUIRED = "APPROVAL_REQUIRED",
}

export enum ExecutionStatus {
  COMPLETED = "COMPLETED",
  BLOCKED = "BLOCKED",
  PENDING_APPROVAL = "PENDING_APPROVAL",
}

export enum RiskLevel {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
}

export enum AgentStatus {
  ACTIVE = "ACTIVE",
  SUSPENDED = "SUSPENDED",
  KILLED = "KILLED",
}

export enum UserStatus {
  ACTIVE = "ACTIVE",
  DISABLED = "DISABLED",
}

export enum PolicyType {
  SENSITIVE_DATA = "SENSITIVE_DATA",
  COST = "COST",
  AUTHORIZED_TOOLS = "AUTHORIZED_TOOLS",
}

export enum PolicySeverity {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  CRITICAL = "CRITICAL",
}

export enum Role {
  ADMINISTRATOR = "ADMINISTRATOR",
  SECURITY_ANALYST = "SECURITY_ANALYST",
  BUSINESS_OWNER = "BUSINESS_OWNER",
  OPERATOR = "OPERATOR",
  VIEWER = "VIEWER",
}

export enum Permission {
  AGENTS_READ = "agents:read",
  AGENTS_WRITE = "agents:write",
  EXECUTIONS_READ = "executions:read",
  EXECUTIONS_CREATE = "executions:create",
  EXECUTIONS_APPROVE = "executions:approve",
  POLICIES_READ = "policies:read",
  POLICIES_WRITE = "policies:write",
  AUDIT_READ = "audit:read",
  DASHBOARD_READ = "dashboard:read",
  ROLES_WRITE = "roles:write",
  AGENTS_CONTROL = "agents:control",
  USERS_READ = "users:read",
  USERS_WRITE = "users:write",
}

export enum AuditAction {
  EXECUTION_ALLOWED = "EXECUTION_ALLOWED",
  EXECUTION_BLOCKED = "EXECUTION_BLOCKED",
  EXECUTION_APPROVAL_REQUIRED = "EXECUTION_APPROVAL_REQUIRED",
  EXECUTION_APPROVED = "EXECUTION_APPROVED",
  EXECUTION_REJECTED = "EXECUTION_REJECTED",
  AGENT_CREATED = "AGENT_CREATED",
  AGENT_UPDATED = "AGENT_UPDATED",
  AGENT_STATUS_CHANGED = "AGENT_STATUS_CHANGED",
  POLICY_CREATED = "POLICY_CREATED",
  POLICY_UPDATED = "POLICY_UPDATED",
  ROLE_CHANGED = "ROLE_CHANGED",
  ACCESS_DENIED = "ACCESS_DENIED",
  LOGIN_SUCCESS = "LOGIN_SUCCESS",
  LOGIN_FAILURE = "LOGIN_FAILURE",
  LOGOUT = "LOGOUT",
  TOKEN_REFRESH = "TOKEN_REFRESH",
  USER_CREATED = "USER_CREATED",
  USER_UPDATED = "USER_UPDATED",
  USER_DELETED = "USER_DELETED",
}

/** Maps a policy decision to the persisted execution status. */
export const DECISION_TO_STATUS: Record<Decision, ExecutionStatus> = {
  [Decision.ALLOWED]: ExecutionStatus.COMPLETED,
  [Decision.BLOCKED]: ExecutionStatus.BLOCKED,
  [Decision.APPROVAL_REQUIRED]: ExecutionStatus.PENDING_APPROVAL,
};

/** Maps a policy decision to the audit action recorded for it. */
export const DECISION_TO_AUDIT_ACTION: Record<Decision, AuditAction> = {
  [Decision.ALLOWED]: AuditAction.EXECUTION_ALLOWED,
  [Decision.BLOCKED]: AuditAction.EXECUTION_BLOCKED,
  [Decision.APPROVAL_REQUIRED]: AuditAction.EXECUTION_APPROVAL_REQUIRED,
};
