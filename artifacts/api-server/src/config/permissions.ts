import { Role, Permission } from "../enums";
import type { PermissionMatrix } from "../types";

/**
 * Centralized RBAC permission matrix. This is the single source of truth for
 * "who can do what" — controllers never hardcode permissions. Adding a
 * capability means editing this matrix, not the route handlers.
 */
export const PERMISSION_MATRIX: PermissionMatrix = {
  [Role.ADMINISTRATOR]: [
    Permission.AGENTS_READ,
    Permission.AGENTS_WRITE,
    Permission.EXECUTIONS_READ,
    Permission.EXECUTIONS_CREATE,
    Permission.EXECUTIONS_APPROVE,
    Permission.POLICIES_READ,
    Permission.POLICIES_WRITE,
    Permission.AUDIT_READ,
    Permission.DASHBOARD_READ,
    Permission.ROLES_WRITE,
    Permission.AGENTS_CONTROL,
  ],
  [Role.SECURITY_ANALYST]: [
    Permission.AGENTS_READ,
    Permission.EXECUTIONS_READ,
    Permission.EXECUTIONS_CREATE,
    Permission.EXECUTIONS_APPROVE,
    Permission.POLICIES_READ,
    Permission.POLICIES_WRITE,
    Permission.AUDIT_READ,
    Permission.DASHBOARD_READ,
    Permission.AGENTS_CONTROL,
  ],
  [Role.BUSINESS_OWNER]: [
    Permission.AGENTS_READ,
    Permission.EXECUTIONS_READ,
    Permission.EXECUTIONS_APPROVE,
    Permission.AUDIT_READ,
    Permission.DASHBOARD_READ,
  ],
  [Role.OPERATOR]: [
    Permission.AGENTS_READ,
    Permission.EXECUTIONS_READ,
    Permission.EXECUTIONS_CREATE,
    Permission.DASHBOARD_READ,
    // Operators run incident response from the agent inventory list, so they
    // can suspend / reactivate / kill an agent directly (governed kill-switch).
    Permission.AGENTS_CONTROL,
  ],
  [Role.VIEWER]: [
    Permission.AGENTS_READ,
    Permission.EXECUTIONS_READ,
    Permission.POLICIES_READ,
    Permission.DASHBOARD_READ,
  ],
};

/** Fails closed: unknown role or missing permission → not allowed. */
export function roleHasPermission(role: Role, permission: Permission): boolean {
  const granted = PERMISSION_MATRIX[role];
  if (!granted) return false;
  return granted.includes(permission);
}
