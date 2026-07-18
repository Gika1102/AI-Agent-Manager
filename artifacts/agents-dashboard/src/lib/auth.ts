import {
  clearSession,
  getSession,
  setSession,
  type Session,
  type SessionUser,
} from "./session";

// Same origin/base as the generated API client (root-relative /api paths).
const AUTH_BASE = "/api/auth";

/** Error carrying the HTTP status so callers can distinguish auth failures
 *  (401) from transient network/server problems. */
export class AuthError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
  permissions: string[];
  redirect: string;
}

interface MeResponse {
  user: SessionUser;
  permissions: string[];
  redirect: string;
}

interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

async function parseError(res: Response): Promise<AuthError> {
  let message = "Falha na autenticação.";
  try {
    const body = await res.json();
    message = body?.error || body?.message || message;
  } catch {
    /* non-JSON error body */
  }
  return new AuthError(message, res.status);
}

/** Authenticate with real credentials and persist the session. */
export async function login(email: string, password: string): Promise<Session> {
  let res: Response;
  try {
    res = await fetch(`${AUTH_BASE}/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new AuthError("Não foi possível conectar ao servidor.");
  }

  if (!res.ok) throw await parseError(res);

  const data = (await res.json()) as LoginResponse;
  const session: Session = {
    user: data.user,
    role: data.user.role,
    permissions: data.permissions,
    redirect: data.redirect,
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
  };
  setSession(session);
  return session;
}

async function fetchMe(accessToken: string): Promise<MeResponse> {
  const res = await fetch(`${AUTH_BASE}/me`, {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as MeResponse;
}

async function fetchRefresh(refreshToken: string): Promise<RefreshResponse> {
  const res = await fetch(`${AUTH_BASE}/refresh`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as RefreshResponse;
}

function applyMe(base: Session, me: MeResponse): Session {
  const updated: Session = {
    ...base,
    user: me.user,
    role: me.user.role,
    permissions: me.permissions,
    redirect: me.redirect,
  };
  setSession(updated);
  return updated;
}

/**
 * Validate the persisted session on load. Refreshes profile/permissions from
 * the server and rotates tokens when the access token has expired. Only clears
 * the session on a genuine auth failure (401) — transient network/server
 * errors keep the user optimistically signed in.
 */
export async function verifySession(): Promise<boolean> {
  const session = getSession();
  if (!session) return false;

  try {
    const me = await fetchMe(session.accessToken);
    applyMe(session, me);
    return true;
  } catch (err) {
    if (!(err instanceof AuthError) || err.status !== 401) {
      // Transient problem — trust the persisted session for now.
      return true;
    }
  }

  // Access token rejected: try to rotate via the refresh token.
  try {
    const refreshed = await fetchRefresh(session.refreshToken);
    const rotated: Session = {
      ...session,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken,
    };
    setSession(rotated);
    const me = await fetchMe(rotated.accessToken);
    applyMe(rotated, me);
    return true;
  } catch (err) {
    if (err instanceof AuthError && err.status === 401) {
      clearSession();
      return false;
    }
    // Transient failure during refresh — keep the session.
    return true;
  }
}

/** Revoke the refresh token server-side (best effort) and clear the session. */
export async function logout(): Promise<void> {
  const session = getSession();
  if (session) {
    try {
      await fetch(`${AUTH_BASE}/logout`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
    } catch {
      /* best effort — clear locally regardless */
    }
  }
  clearSession();
}
