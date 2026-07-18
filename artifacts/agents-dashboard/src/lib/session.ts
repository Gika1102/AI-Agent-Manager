import { useSyncExternalStore } from "react";

const KEY = "nexus-session";
const EVENT = "nexus-session-change";

/** Authenticated user profile as returned by the auth API. */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  status: string;
  lastLogin: string | null;
}

/** The full persisted session: identity, RBAC context and tokens. */
export interface Session {
  user: SessionUser;
  role: string;
  permissions: string[];
  redirect: string;
  accessToken: string;
  refreshToken: string;
}

/** Permission strings — mirror of the backend RBAC capabilities. */
export const Permissions = {
  EXECUTIONS_CREATE: "executions:create",
  EXECUTIONS_APPROVE: "executions:approve",
  AGENTS_CONTROL: "agents:control",
} as const;

/** Human-readable role labels for the shell header. */
const ROLE_LABELS: Record<string, string> = {
  ADMINISTRATOR: "Administrador",
  SECURITY_ANALYST: "Analista de Segurança",
  BUSINESS_OWNER: "Dono de Negócio",
  OPERATOR: "Operador",
  VIEWER: "Visualizador",
};

export function roleLabel(role: string | undefined): string {
  if (!role) return "";
  return ROLE_LABELS[role] ?? role;
}

/** All role dashboard routes the app knows about. */
export const ROLE_DASHBOARD_PATHS = [
  "/dashboard/admin",
  "/dashboard/security",
  "/dashboard/business",
  "/dashboard/operator",
  "/dashboard/viewer",
];

function read(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    // Basic shape guard: a valid session must carry an identity and tokens.
    if (!parsed?.user?.id || !parsed.accessToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

let cached: Session | null = read();

function notify() {
  cached = read();
  window.dispatchEvent(new Event(EVENT));
}

/** Non-hook accessor for use outside React (auth client, header getters). */
export function getSession(): Session | null {
  return cached;
}

export function setSession(session: Session) {
  localStorage.setItem(KEY, JSON.stringify(session));
  notify();
}

export function clearSession() {
  localStorage.removeItem(KEY);
  notify();
}

export function hasPermission(
  session: Session | null,
  permission: string,
): boolean {
  return !!session?.permissions?.includes(permission);
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, () => cached);
}

/** Convenience hook for permission-gated UI. */
export function useHasPermission(permission: string): boolean {
  const session = useSession();
  return hasPermission(session, permission);
}
