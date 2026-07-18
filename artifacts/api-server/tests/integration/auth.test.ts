import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createTestDatabase, type TestDatabase } from "../helpers/test-db.ts";

/**
 * Coverage of the authentication + user-management backend against a throwaway
 * seeded SQLite database: login success/failure, /auth/me with and without a
 * token, refresh (valid/invalid), logout invalidating a refresh token, and the
 * user-CRUD RBAC matrix (administrator allowed, other roles forbidden,
 * unauthenticated rejected). Also confirms auth events land in the audit trail.
 */

let db: TestDatabase;
let server: Server;
let baseUrl: string;

const ADMIN = { email: "admin@agentguard.com", password: "Admin@123" };
const VIEWER = { email: "viewer@agentguard.com", password: "Viewer@123" };

async function post(path: string, body: unknown, token?: string) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (token) headers["authorization"] = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

async function get(path: string, token?: string) {
  const headers: Record<string, string> = {};
  if (token) headers["authorization"] = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, { headers });
  return { status: res.status, json: await res.json().catch(() => null) };
}

async function loginAs(cred: { email: string; password: string }) {
  const { json } = await post("/api/auth/login", cred);
  return json as { accessToken: string; refreshToken: string; user: any };
}

before(async () => {
  // Raise the rate limits before the app (and its config) are imported: this
  // suite performs far more logins/requests than the production defaults allow.
  process.env["LOGIN_RATE_LIMIT_MAX"] = "100000";
  process.env["RATE_LIMIT_MAX"] = "100000";
  db = createTestDatabase();
  const { default: app } = await import("../../src/app.ts");
  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  if (db) db.cleanup();
});

describe("POST /api/auth/login", () => {
  it("returns tokens and user for valid credentials", async () => {
    const { status, json } = await post("/api/auth/login", ADMIN);
    assert.equal(status, 200);
    assert.equal(typeof json.accessToken, "string");
    assert.equal(typeof json.refreshToken, "string");
    assert.equal(json.user.email, ADMIN.email);
    assert.equal(json.user.role, "ADMINISTRATOR");
    // The password hash must never be exposed.
    assert.equal(json.user.passwordHash, undefined);
    // Role-aware fields the frontend needs.
    assert.ok(Array.isArray(json.permissions));
    assert.ok(json.permissions.includes("users:write"));
    assert.equal(json.redirect, "/dashboard/admin");
  });

  it("returns 401 { error: 'Invalid credentials' } for a wrong password", async () => {
    const { status, json } = await post("/api/auth/login", {
      email: ADMIN.email,
      password: "wrong-password",
    });
    assert.equal(status, 401);
    assert.equal(json.error, "Invalid credentials");
  });

  it("returns 401 for an unknown email", async () => {
    const { status, json } = await post("/api/auth/login", {
      email: "nobody@agentguard.com",
      password: "whatever",
    });
    assert.equal(status, 401);
    assert.equal(json.error, "Invalid credentials");
  });

  it("returns 400 for a malformed request", async () => {
    const { status } = await post("/api/auth/login", { email: "not-an-email" });
    assert.equal(status, 400);
  });
});

describe("GET /api/auth/me", () => {
  it("returns the current user with a valid access token", async () => {
    const { accessToken } = await loginAs(ADMIN);
    const { status, json } = await get("/api/auth/me", accessToken);
    assert.equal(status, 200);
    assert.equal(json.user.email, ADMIN.email);
    // Same role-aware context returned by login.
    assert.ok(Array.isArray(json.permissions));
    assert.ok(json.permissions.includes("users:write"));
    assert.equal(json.redirect, "/dashboard/admin");
  });

  it("returns 401 without a token", async () => {
    const { status } = await get("/api/auth/me");
    assert.equal(status, 401);
  });

  it("returns 401 with a garbage token", async () => {
    const { status } = await get("/api/auth/me", "not.a.jwt");
    assert.equal(status, 401);
  });
});

describe("POST /api/auth/refresh", () => {
  it("issues a fresh access token from a valid refresh token", async () => {
    const { refreshToken } = await loginAs(ADMIN);
    const { status, json } = await post("/api/auth/refresh", { refreshToken });
    assert.equal(status, 200);
    assert.equal(typeof json.accessToken, "string");
    assert.equal(typeof json.refreshToken, "string");
    // Rotated: a new refresh token is returned.
    assert.notEqual(json.refreshToken, refreshToken);
    // The new access token works.
    const me = await get("/api/auth/me", json.accessToken);
    assert.equal(me.status, 200);
  });

  it("rejects an invalid refresh token with 401", async () => {
    const { status } = await post("/api/auth/refresh", {
      refreshToken: "does-not-exist",
    });
    assert.equal(status, 401);
  });

  it("rejects a rotated (already-used) refresh token with 401", async () => {
    const { refreshToken } = await loginAs(ADMIN);
    const first = await post("/api/auth/refresh", { refreshToken });
    assert.equal(first.status, 200);
    // The original token was rotated out and can no longer be used.
    const second = await post("/api/auth/refresh", { refreshToken });
    assert.equal(second.status, 401);
  });
});

describe("POST /api/auth/logout", () => {
  it("revokes the refresh token so a subsequent refresh fails", async () => {
    const { accessToken, refreshToken } = await loginAs(ADMIN);
    const out = await post("/api/auth/logout", { refreshToken }, accessToken);
    assert.equal(out.status, 200);

    const refresh = await post("/api/auth/refresh", { refreshToken });
    assert.equal(refresh.status, 401);
  });

  it("returns 401 when unauthenticated", async () => {
    const { status } = await post("/api/auth/logout", {
      refreshToken: "whatever",
    });
    assert.equal(status, 401);
  });
});

describe("User management RBAC", () => {
  it("401 when unauthenticated", async () => {
    const { status } = await get("/api/users");
    assert.equal(status, 401);
  });

  it("administrator can list, create, update and delete users", async () => {
    const { accessToken } = await loginAs(ADMIN);

    const list = await get("/api/users", accessToken);
    assert.equal(list.status, 200);
    assert.ok(Array.isArray(list.json));
    assert.ok(list.json.length >= 5);

    const created = await post(
      "/api/users",
      {
        name: "Test Engineer",
        email: "engineer@agentguard.com",
        password: "engineer123",
        role: "OPERATOR",
        department: "Platform",
      },
      accessToken,
    );
    assert.equal(created.status, 201);
    assert.equal(created.json.email, "engineer@agentguard.com");
    assert.equal(created.json.passwordHash, undefined);
    const newId = created.json.id;

    const updated = await fetch(`${baseUrl}/api/users/${newId}`, {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ department: "Security", status: "DISABLED" }),
    });
    assert.equal(updated.status, 200);
    const updatedJson = await updated.json();
    assert.equal(updatedJson.department, "Security");
    assert.equal(updatedJson.status, "DISABLED");

    const del = await fetch(`${baseUrl}/api/users/${newId}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${accessToken}` },
    });
    assert.equal(del.status, 204);
  });

  it("403 for a role lacking users:write (viewer) on create", async () => {
    const { accessToken } = await loginAs(VIEWER);
    const created = await post(
      "/api/users",
      {
        name: "Nope",
        email: "nope@agentguard.com",
        password: "nope12345",
        role: "VIEWER",
      },
      accessToken,
    );
    assert.equal(created.status, 403);
  });

  it("403 for a viewer even on read (no users:read)", async () => {
    const { accessToken } = await loginAs(VIEWER);
    const list = await get("/api/users", accessToken);
    assert.equal(list.status, 403);
  });
});

describe("Auth events are audited", () => {
  it("records LOGIN_SUCCESS and LOGIN_FAILURE in the shared audit trail", async () => {
    await post("/api/auth/login", ADMIN);
    await post("/api/auth/login", { email: ADMIN.email, password: "bad" });

    const { accessToken } = await loginAs(ADMIN);
    // Admin holds audit:read via the legacy header route.
    const { status, json } = await fetch(`${baseUrl}/api/audit?limit=100`, {
      headers: { "x-user-id": "user-admin" },
    }).then(async (r) => ({ status: r.status, json: await r.json() }));
    void accessToken;

    assert.equal(status, 200);
    const actions = new Set(json.map((e: any) => e.action));
    assert.ok(actions.has("LOGIN_SUCCESS"), "expected a LOGIN_SUCCESS event");
    assert.ok(actions.has("LOGIN_FAILURE"), "expected a LOGIN_FAILURE event");
    // IP / user agent captured on auth events.
    const login = json.find((e: any) => e.action === "LOGIN_SUCCESS");
    assert.ok(login.ipAddress, "expected an ipAddress on the login event");
  });
});
