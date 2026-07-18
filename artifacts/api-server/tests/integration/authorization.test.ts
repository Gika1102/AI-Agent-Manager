import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { createTestDatabase, type TestDatabase } from "../helpers/test-db.ts";
import { roleHasPermission } from "../../src/config/permissions.ts";
import { Permission, Role } from "../../src/enums/index.ts";

/**
 * Authorization matrix coverage for the RBAC spec. Exercises the allow/deny
 * cases against the endpoints that actually exist today:
 *   - an administrator reaches every existing surface (JWT + governance);
 *   - a security analyst cannot manage users (403);
 *   - a viewer cannot create executions (403);
 *   - an unauthenticated caller of a JWT-protected route gets 401.
 * Capabilities with no HTTP route yet (operator→agents:write,
 * business-owner→policies:write) are proven at the permission-matrix level so
 * the spec's intent is still verified. This file is kept distinct from the
 * auth integration suite and any policy/execution read-coverage work.
 */

let db: TestDatabase;
let server: Server;
let baseUrl: string;

const ADMIN = { email: "admin@agentguard.com", password: "Admin@123" };
const SECURITY = { email: "security@agentguard.com", password: "Security@123" };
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

async function get(path: string, opts: { token?: string; userId?: string } = {}) {
  const headers: Record<string, string> = {};
  if (opts.token) headers["authorization"] = `Bearer ${opts.token}`;
  if (opts.userId) headers["x-user-id"] = opts.userId;
  const res = await fetch(`${baseUrl}${path}`, { headers });
  return { status: res.status, json: await res.json().catch(() => null) };
}

async function loginAs(cred: { email: string; password: string }) {
  const { json } = await post("/api/auth/login", cred);
  return json as { accessToken: string; refreshToken: string };
}

before(async () => {
  // Raise the rate limits before the app (and its config) are imported.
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

describe("Authorization matrix — administrator", () => {
  it("reaches the JWT user-management surface", async () => {
    const { accessToken } = await loginAs(ADMIN);
    const list = await get("/api/users", { token: accessToken });
    assert.equal(list.status, 200);
    assert.ok(Array.isArray(list.json));
  });

  it("reaches every governance surface (header identity)", async () => {
    for (const path of [
      "/api/agents",
      "/api/executions",
      "/api/policies",
      "/api/dashboard",
      "/api/audit",
    ]) {
      const { status } = await get(path, { userId: "user-admin" });
      assert.equal(status, 200, `expected 200 for admin on ${path}`);
    }
  });
});

describe("Authorization matrix — security analyst", () => {
  it("cannot manage users (403 on create)", async () => {
    const { accessToken } = await loginAs(SECURITY);
    const created = await post(
      "/api/users",
      {
        name: "Nope",
        email: "sec-nope@agentguard.com",
        password: "nope12345",
        role: "VIEWER",
        department: "Security",
      },
      accessToken,
    );
    assert.equal(created.status, 403);
  });
});

describe("Authorization matrix — viewer", () => {
  it("cannot create executions (403)", async () => {
    const read = await get("/api/executions", { userId: "user-viewer" });
    assert.equal(read.status, 200, "viewer can read executions");

    // Header identity resolves to the viewer; execution create requires
    // executions:create, which a viewer lacks.
    const res = await fetch(`${baseUrl}/api/executions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-user-id": "user-viewer",
      },
      body: JSON.stringify({
        agentId: 1,
        input: "summarize the latest support ticket",
      }),
    });
    assert.equal(res.status, 403);
  });
});

describe("Authorization matrix — unauthenticated", () => {
  it("returns 401 on a JWT-protected route without a token", async () => {
    const { status } = await get("/api/users");
    assert.equal(status, 401);
  });
});

describe("Authorization matrix — permission-matrix-only capabilities", () => {
  it("operators lack agents:write", () => {
    assert.equal(
      roleHasPermission(Role.OPERATOR, Permission.AGENTS_WRITE),
      false,
    );
  });

  it("business owners lack policies:write", () => {
    assert.equal(
      roleHasPermission(Role.BUSINESS_OWNER, Permission.POLICIES_WRITE),
      false,
    );
  });
});
